package state_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/riley-rangel/pendulo/internal/state"
)

func TestSaveAndLoad(t *testing.T) {
	dir := t.TempDir()

	s := state.State{
		RepoURL:  "git@github.com:riley-rangel/.dotfiles.git",
		RepoPath: filepath.Join(dir, "repo"),
	}

	if err := state.Save(s, dir); err != nil {
		t.Fatalf("Save: %v", err)
	}

	got, err := state.Load(dir)
	if err != nil {
		t.Fatalf("Load: %v", err)
	}

	if got.RepoURL != s.RepoURL {
		t.Errorf("RepoURL: expected %q, got %q", s.RepoURL, got.RepoURL)
	}
	if got.RepoPath != s.RepoPath {
		t.Errorf("RepoPath: expected %q, got %q", s.RepoPath, got.RepoPath)
	}
}

func TestLoad_NoStateFile(t *testing.T) {
	dir := t.TempDir()

	got, err := state.Load(dir)
	if err != nil {
		t.Fatalf("expected no error for missing state file, got %v", err)
	}
	if got.RepoURL != "" || got.RepoPath != "" {
		t.Errorf("expected zero-value state, got %+v", got)
	}
}

func TestSave_CreatesDirectory(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "pendulo")

	s := state.State{RepoURL: "git@github.com:example/repo.git", RepoPath: "/tmp/repo"}
	if err := state.Save(s, dir); err != nil {
		t.Fatalf("Save: %v", err)
	}

	if _, err := os.Stat(filepath.Join(dir, "state.json")); err != nil {
		t.Errorf("state.json not created: %v", err)
	}
}
