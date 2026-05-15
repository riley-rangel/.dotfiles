package cmd_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/riley-rangel/pendulo/cmd"
	"github.com/riley-rangel/pendulo/internal/state"
)

// makeInitializedPendulo sets up a remote repo and runs Sync with URL so state is saved.
// Returns (penduloDir, remoteDir, secondCloneDir) for further manipulation.
func makeInitializedPendulo(t *testing.T) (penduloDir, remote, second string) {
	t.Helper()

	base := t.TempDir()
	remote = filepath.Join(base, "remote.git")
	staging := filepath.Join(base, "staging")
	homeDir := filepath.Join(base, "home")
	penduloDir = filepath.Join(base, ".pendulo")

	run(t, "", "git", "init", "--bare", remote)
	run(t, "", "git", "clone", remote, staging)
	run(t, staging, "git", "config", "user.email", "test@example.com")
	run(t, staging, "git", "config", "user.name", "Test")

	if err := os.MkdirAll(filepath.Join(staging, "shell"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(staging, "shell", ".zshrc"), []byte("# original"), 0o644); err != nil {
		t.Fatal(err)
	}

	dst := filepath.Join(homeDir, ".zshrc")
	yaml := "links:\n  - src: shell/.zshrc\n    dst: " + dst + "\n"
	if err := os.WriteFile(filepath.Join(staging, "pendulo.yaml"), []byte(yaml), 0o644); err != nil {
		t.Fatal(err)
	}

	run(t, staging, "git", "add", ".")
	run(t, staging, "git", "commit", "-m", "init")
	run(t, staging, "git", "push", "-u", "origin", "HEAD")

	if err := cmd.Sync(cmd.SyncArgs{URL: remote, PenduloDir: penduloDir}); err != nil {
		t.Fatalf("initial Sync: %v", err)
	}

	second = filepath.Join(base, "second")
	run(t, "", "git", "clone", remote, second)
	run(t, second, "git", "config", "user.email", "test@example.com")
	run(t, second, "git", "config", "user.name", "Test")

	return penduloDir, remote, second
}

func TestSync_PullsRemoteChanges(t *testing.T) {
	penduloDir, _, second := makeInitializedPendulo(t)

	// push a new commit from second clone
	if err := os.WriteFile(filepath.Join(second, "shell", ".zshrc"), []byte("# updated"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, second, "git", "add", ".")
	run(t, second, "git", "commit", "-m", "update zshrc")
	run(t, second, "git", "push")

	if err := cmd.Sync(cmd.SyncArgs{PenduloDir: penduloDir}); err != nil {
		t.Fatalf("Sync: %v", err)
	}

	content, err := os.ReadFile(filepath.Join(penduloDir, "repo", "shell", ".zshrc"))
	if err != nil {
		t.Fatal(err)
	}
	if string(content) != "# updated" {
		t.Errorf("expected pulled content, got %q", content)
	}
}

func TestSync_PushesLocalChanges(t *testing.T) {
	penduloDir, remote, _ := makeInitializedPendulo(t)

	repoPath := filepath.Join(penduloDir, "repo")
	run(t, repoPath, "git", "config", "user.email", "test@example.com")
	run(t, repoPath, "git", "config", "user.name", "Test")

	if err := os.WriteFile(filepath.Join(repoPath, "shell", ".zshrc"), []byte("# local change"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, repoPath, "git", "add", ".")
	run(t, repoPath, "git", "commit", "-m", "local change")

	if err := cmd.Sync(cmd.SyncArgs{PenduloDir: penduloDir}); err != nil {
		t.Fatalf("Sync: %v", err)
	}

	// verify via fresh clone
	verify := filepath.Join(t.TempDir(), "verify")
	run(t, "", "git", "clone", remote, verify)
	content, err := os.ReadFile(filepath.Join(verify, "shell", ".zshrc"))
	if err != nil {
		t.Fatal(err)
	}
	if string(content) != "# local change" {
		t.Errorf("expected pushed content, got %q", content)
	}
}

func TestSync_ErrorWithoutState(t *testing.T) {
	penduloDir := t.TempDir()
	err := cmd.Sync(cmd.SyncArgs{PenduloDir: penduloDir})
	if err == nil {
		t.Fatal("expected error when no URL and no state, got nil")
	}
}

func TestSync_ErrorOnConflict(t *testing.T) {
	penduloDir, _, second := makeInitializedPendulo(t)
	repoPath := filepath.Join(penduloDir, "repo")

	run(t, repoPath, "git", "config", "user.email", "test@example.com")
	run(t, repoPath, "git", "config", "user.name", "Test")

	// local commit
	if err := os.WriteFile(filepath.Join(repoPath, "shell", ".zshrc"), []byte("# local"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, repoPath, "git", "add", ".")
	run(t, repoPath, "git", "commit", "-m", "local")

	// conflicting remote commit
	if err := os.WriteFile(filepath.Join(second, "shell", ".zshrc"), []byte("# remote"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, second, "git", "add", ".")
	run(t, second, "git", "commit", "-m", "remote")
	run(t, second, "git", "push")

	err := cmd.Sync(cmd.SyncArgs{PenduloDir: penduloDir})
	if err == nil {
		t.Fatal("expected conflict error, got nil")

	}

	// state should still be intact after conflict
	st, loadErr := state.Load(penduloDir)
	if loadErr != nil {
		t.Fatalf("state.Load: %v", loadErr)
	}
	if st.RepoURL == "" {
		t.Error("expected state to be preserved after conflict")
	}
}
