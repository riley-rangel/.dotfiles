package git_test

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"

	"github.com/riley-rangel/pendulo/internal/git"
)

// makeRepo initializes a bare git repo to act as a remote, clones it locally,
// makes an initial commit, and pushes. Returns (remoteDir, localDir).
func makeRepo(t *testing.T) (string, string) {
	t.Helper()

	base := t.TempDir()
	remote := filepath.Join(base, "remote.git")
	local := filepath.Join(base, "local")

	run(t, "", "git", "init", "--bare", remote)
	run(t, "", "git", "clone", remote, local)
	run(t, local, "git", "config", "user.email", "test@example.com")
	run(t, local, "git", "config", "user.name", "Test")

	// initial commit so the remote has a main branch
	f := filepath.Join(local, "README.md")
	if err := os.WriteFile(f, []byte("hello"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, local, "git", "add", ".")
	run(t, local, "git", "commit", "-m", "init")
	run(t, local, "git", "push", "-u", "origin", "HEAD")

	return remote, local
}

func run(t *testing.T, dir string, args ...string) {
	t.Helper()
	cmd := exec.Command(args[0], args[1:]...)
	cmd.Dir = dir
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("command %v failed: %v\n%s", args, err, out)
	}
}

func TestClone(t *testing.T) {
	remote, _ := makeRepo(t)
	dest := filepath.Join(t.TempDir(), "cloned")

	if err := git.Clone(remote, dest); err != nil {
		t.Fatalf("Clone: %v", err)
	}

	if _, err := os.Stat(filepath.Join(dest, ".git")); err != nil {
		t.Error("expected .git directory after clone")
	}
}

func TestClone_InvalidURL(t *testing.T) {
	err := git.Clone("not-a-valid-url", filepath.Join(t.TempDir(), "dest"))
	if err == nil {
		t.Fatal("expected error for invalid URL, got nil")
	}
}

func TestPull(t *testing.T) {
	remote, local := makeRepo(t)

	// make a commit directly on the remote via a second clone
	second := filepath.Join(t.TempDir(), "second")
	run(t, "", "git", "clone", remote, second)
	run(t, second, "git", "config", "user.email", "test@example.com")
	run(t, second, "git", "config", "user.name", "Test")
	f := filepath.Join(second, "new.md")
	if err := os.WriteFile(f, []byte("new"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, second, "git", "add", ".")
	run(t, second, "git", "commit", "-m", "add new.md")
	run(t, second, "git", "push")

	if err := git.Pull(local); err != nil {
		t.Fatalf("Pull: %v", err)
	}

	if _, err := os.Stat(filepath.Join(local, "new.md")); err != nil {
		t.Error("expected new.md after pull")
	}
}

func TestPush(t *testing.T) {
	remote, local := makeRepo(t)

	f := filepath.Join(local, "pushed.md")
	if err := os.WriteFile(f, []byte("pushed"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, local, "git", "add", ".")
	run(t, local, "git", "commit", "-m", "add pushed.md")

	if err := git.Push(local); err != nil {
		t.Fatalf("Push: %v", err)
	}

	// verify remote received the commit
	verify := filepath.Join(t.TempDir(), "verify")
	run(t, "", "git", "clone", remote, verify)
	if _, err := os.Stat(filepath.Join(verify, "pushed.md")); err != nil {
		t.Error("expected pushed.md in remote after push")
	}
}

func TestStatus_Clean(t *testing.T) {
	_, local := makeRepo(t)

	status, err := git.Status(local)
	if err != nil {
		t.Fatalf("Status: %v", err)
	}

	if status.Ahead != 0 || status.Behind != 0 || status.Dirty {
		t.Errorf("expected clean status, got %+v", status)
	}
}

func TestStatus_Ahead(t *testing.T) {
	_, local := makeRepo(t)

	run(t, local, "git", "config", "user.email", "test@example.com")
	run(t, local, "git", "config", "user.name", "Test")
	f := filepath.Join(local, "local.md")
	if err := os.WriteFile(f, []byte("local"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(t, local, "git", "add", ".")
	run(t, local, "git", "commit", "-m", "local commit")

	status, err := git.Status(local)
	if err != nil {
		t.Fatalf("Status: %v", err)
	}
	if status.Ahead != 1 {
		t.Errorf("expected ahead=1, got %d", status.Ahead)
	}
}

func TestStatus_Dirty(t *testing.T) {
	_, local := makeRepo(t)

	f := filepath.Join(local, "dirty.md")
	if err := os.WriteFile(f, []byte("untracked"), 0o644); err != nil {
		t.Fatal(err)
	}

	status, err := git.Status(local)
	if err != nil {
		t.Fatalf("Status: %v", err)
	}
	if !status.Dirty {
		t.Error("expected dirty=true for untracked file")
	}
}
