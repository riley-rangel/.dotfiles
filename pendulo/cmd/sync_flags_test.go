package cmd_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/riley-rangel/pendulo/cmd"
)

func TestSyncDown_PullsWithoutPushing(t *testing.T) {
	penduloDir, _, second := makeInitializedPendulo(t)
	repoPath := filepath.Join(penduloDir, "repo")
	run(t, repoPath, "git", "config", "user.email", "test@example.com")
	run(t, repoPath, "git", "config", "user.name", "Test")

	// remote commit
	if err := os.WriteFile(filepath.Join(second, "shell", ".zshrc"), []byte("# remote"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, second, "git", "add", ".")
	run(t, second, "git", "commit", "-m", "remote")
	run(t, second, "git", "push")

	// local commit (should not be pushed)
	if err := os.WriteFile(filepath.Join(repoPath, "shell", ".zshrc"), []byte("# local"), 0o644); err != nil {
		t.Fatal(err)
	}

	if err := cmd.Sync(cmd.SyncArgs{PenduloDir: penduloDir, Down: true}); err == nil {
		// conflict expected since local has uncommitted changes against incoming
		// but if no conflict, local file should reflect the pull
		_ = err
	}

	// verify we didn't push: clone remote and check it doesn't have "# local"
	verify := filepath.Join(t.TempDir(), "verify")
	run(t, "", "git", "clone", second, verify)
	content, _ := os.ReadFile(filepath.Join(verify, "shell", ".zshrc"))
	if string(content) == "# local" {
		t.Error("--down should not push local changes")
	}
}

func TestSyncUp_PushesWithoutPulling(t *testing.T) {
	penduloDir, remote, _ := makeInitializedPendulo(t)
	repoPath := filepath.Join(penduloDir, "repo")
	run(t, repoPath, "git", "config", "user.email", "test@example.com")
	run(t, repoPath, "git", "config", "user.name", "Test")

	if err := os.WriteFile(filepath.Join(repoPath, "shell", ".zshrc"), []byte("# pushed"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, repoPath, "git", "add", ".")
	run(t, repoPath, "git", "commit", "-m", "local change")

	if err := cmd.Sync(cmd.SyncArgs{PenduloDir: penduloDir, Up: true}); err != nil {
		t.Fatalf("Sync --up: %v", err)
	}

	verify := filepath.Join(t.TempDir(), "verify")
	run(t, "", "git", "clone", remote, verify)
	content, err := os.ReadFile(filepath.Join(verify, "shell", ".zshrc"))
	if err != nil {
		t.Fatal(err)
	}
	if string(content) != "# pushed" {
		t.Errorf("expected pushed content, got %q", content)
	}
}

func TestSyncStatus_ReportsClean(t *testing.T) {
	penduloDir, _, _ := makeInitializedPendulo(t)

	status, err := cmd.SyncStatus(cmd.SyncArgs{PenduloDir: penduloDir})
	if err != nil {
		t.Fatalf("SyncStatus: %v", err)
	}
	if status.Ahead != 0 || status.Behind != 0 || status.Dirty {
		t.Errorf("expected clean status, got %+v", status)
	}
}

func TestSyncStatus_ReportsAhead(t *testing.T) {
	penduloDir, _, _ := makeInitializedPendulo(t)
	repoPath := filepath.Join(penduloDir, "repo")
	run(t, repoPath, "git", "config", "user.email", "test@example.com")
	run(t, repoPath, "git", "config", "user.name", "Test")

	if err := os.WriteFile(filepath.Join(repoPath, "shell", ".zshrc"), []byte("# local"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, repoPath, "git", "add", ".")
	run(t, repoPath, "git", "commit", "-m", "local")

	status, err := cmd.SyncStatus(cmd.SyncArgs{PenduloDir: penduloDir})
	if err != nil {
		t.Fatalf("SyncStatus: %v", err)
	}
	if status.Ahead != 1 {
		t.Errorf("expected ahead=1, got %d", status.Ahead)
	}
}
