package cmd_test

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"

	"github.com/riley-rangel/pendulo/cmd"
)

// makeRemote sets up a bare git repo with a pendulo.yaml and the files it references.
func makeRemote(t *testing.T) string {
	t.Helper()

	base := t.TempDir()
	remote := filepath.Join(base, "remote.git")
	staging := filepath.Join(base, "staging")

	run(t, "", "git", "init", "--bare", remote)
	run(t, "", "git", "clone", remote, staging)
	run(t, staging, "git", "config", "user.email", "test@example.com")
	run(t, staging, "git", "config", "user.name", "Test")

	// create the dotfile that will be symlinked
	if err := os.MkdirAll(filepath.Join(staging, "shell"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(staging, "shell", ".zshrc"), []byte("# zsh config"), 0o644); err != nil {
		t.Fatal(err)
	}

	// create pendulo.yaml
	yaml := "links:\n  - src: shell/.zshrc\n    dst: " + filepath.Join(base, "home", ".zshrc") + "\n"
	if err := os.WriteFile(filepath.Join(staging, "pendulo.yaml"), []byte(yaml), 0o644); err != nil {
		t.Fatal(err)
	}

	run(t, staging, "git", "add", ".")
	run(t, staging, "git", "commit", "-m", "init")
	run(t, staging, "git", "push", "-u", "origin", "HEAD")

	return remote
}

func run(t *testing.T, dir string, args ...string) {
	t.Helper()
	c := exec.Command(args[0], args[1:]...)
	c.Dir = dir
	out, err := c.CombinedOutput()
	if err != nil {
		t.Fatalf("%v: %v\n%s", args, err, out)
	}
}

func TestSyncWithURL_ClonesAndSymlinks(t *testing.T) {
	remote := makeRemote(t)
	penduloDir := filepath.Join(t.TempDir(), ".pendulo")

	if err := cmd.Sync(cmd.SyncArgs{
		URL:        remote,
		PenduloDir: penduloDir,
	}); err != nil {
		t.Fatalf("Sync: %v", err)
	}

	// repo should be cloned
	repoPath := filepath.Join(penduloDir, "repo")
	if _, err := os.Stat(filepath.Join(repoPath, ".git")); err != nil {
		t.Error("expected cloned repo at pendulo/repo")
	}

	// state should be saved
	stateFile := filepath.Join(penduloDir, "state.json")
	if _, err := os.Stat(stateFile); err != nil {
		t.Error("expected state.json to be written")
	}
}

func TestSyncWithURL_SymlinksFiles(t *testing.T) {
	base := t.TempDir()
	remote := filepath.Join(base, "remote.git")
	staging := filepath.Join(base, "staging")
	homeDir := filepath.Join(base, "home")

	run(t, "", "git", "init", "--bare", remote)
	run(t, "", "git", "clone", remote, staging)
	run(t, staging, "git", "config", "user.email", "test@example.com")
	run(t, staging, "git", "config", "user.name", "Test")

	if err := os.MkdirAll(filepath.Join(staging, "shell"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(staging, "shell", ".zshrc"), []byte("# zsh"), 0o644); err != nil {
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

	penduloDir := filepath.Join(base, ".pendulo")
	if err := cmd.Sync(cmd.SyncArgs{URL: remote, PenduloDir: penduloDir}); err != nil {
		t.Fatalf("Sync: %v", err)
	}

	target, err := os.Readlink(dst)
	if err != nil {
		t.Fatalf("expected symlink at %s: %v", dst, err)
	}

	expected := filepath.Join(penduloDir, "repo", "shell", ".zshrc")
	if target != expected {
		t.Errorf("expected symlink target %q, got %q", expected, target)
	}
}
