package git

import (
	"fmt"
	"os/exec"
	"strconv"
	"strings"
)

type RepoStatus struct {
	Ahead  int
	Behind int
	Dirty  bool
}

func Clone(url, dest string) error {
	return run("", "git", "clone", url, dest)
}

func Pull(repoPath string) error {
	return run(repoPath, "git", "pull", "--rebase")
}

func Push(repoPath string) error {
	return run(repoPath, "git", "push")
}

func Status(repoPath string) (RepoStatus, error) {
	if err := run(repoPath, "git", "fetch"); err != nil {
		return RepoStatus{}, fmt.Errorf("fetch: %w", err)
	}

	ahead, behind, err := aheadBehind(repoPath)
	if err != nil {
		return RepoStatus{}, err
	}

	dirty, err := isDirty(repoPath)
	if err != nil {
		return RepoStatus{}, err
	}

	return RepoStatus{Ahead: ahead, Behind: behind, Dirty: dirty}, nil
}

func aheadBehind(repoPath string) (ahead, behind int, err error) {
	out, err := output(repoPath, "git", "rev-list", "--left-right", "--count", "HEAD...@{u}")
	if err != nil {
		return 0, 0, fmt.Errorf("rev-list: %w", err)
	}

	parts := strings.Fields(strings.TrimSpace(out))
	if len(parts) != 2 {
		return 0, 0, fmt.Errorf("unexpected rev-list output: %q", out)
	}

	ahead, err = strconv.Atoi(parts[0])
	if err != nil {
		return 0, 0, err
	}
	behind, err = strconv.Atoi(parts[1])
	if err != nil {
		return 0, 0, err
	}
	return ahead, behind, nil
}

func isDirty(repoPath string) (bool, error) {
	out, err := output(repoPath, "git", "status", "--porcelain")
	if err != nil {
		return false, err
	}
	return strings.TrimSpace(out) != "", nil
}

func run(dir string, args ...string) error {
	cmd := exec.Command(args[0], args[1:]...)
	cmd.Dir = dir
	out, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("%s: %w\n%s", strings.Join(args, " "), err, out)
	}
	return nil
}

func output(dir string, args ...string) (string, error) {
	cmd := exec.Command(args[0], args[1:]...)
	cmd.Dir = dir
	out, err := cmd.CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("%s: %w\n%s", strings.Join(args, " "), err, out)
	}
	return string(out), nil
}
