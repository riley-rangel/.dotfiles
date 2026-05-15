package config_test

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/riley-rangel/pendulo/internal/config"
)

func TestParse_ValidConfig(t *testing.T) {
	input := `
links:
  - src: shell/.zshrc
    dst: ~/.zshrc
  - src: git/.gitconfig
    dst: ~/.gitconfig
`
	cfg, err := config.Parse(strings.NewReader(input))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(cfg.Links) != 2 {
		t.Fatalf("expected 2 links, got %d", len(cfg.Links))
	}

	home, _ := os.UserHomeDir()

	if cfg.Links[0].Src != "shell/.zshrc" {
		t.Errorf("expected src shell/.zshrc, got %s", cfg.Links[0].Src)
	}
	if cfg.Links[0].Dst != filepath.Join(home, ".zshrc") {
		t.Errorf("expected dst %s, got %s", filepath.Join(home, ".zshrc"), cfg.Links[0].Dst)
	}
}

func TestParse_EmptyLinks(t *testing.T) {
	input := `links: []`
	_, err := config.Parse(strings.NewReader(input))
	if err == nil {
		t.Fatal("expected error for empty links, got nil")
	}
}

func TestParse_MissingLinks(t *testing.T) {
	input := `{}`
	_, err := config.Parse(strings.NewReader(input))
	if err == nil {
		t.Fatal("expected error for missing links, got nil")
	}
}

func TestParse_AbsoluteSrc(t *testing.T) {
	input := `
links:
  - src: /absolute/path/.zshrc
    dst: ~/.zshrc
`
	_, err := config.Parse(strings.NewReader(input))
	if err == nil {
		t.Fatal("expected error for absolute src path, got nil")
	}
}

func TestParse_MissingSrc(t *testing.T) {
	input := `
links:
  - dst: ~/.zshrc
`
	_, err := config.Parse(strings.NewReader(input))
	if err == nil {
		t.Fatal("expected error for missing src, got nil")
	}
}

func TestParse_MissingDst(t *testing.T) {
	input := `
links:
  - src: shell/.zshrc
`
	_, err := config.Parse(strings.NewReader(input))
	if err == nil {
		t.Fatal("expected error for missing dst, got nil")
	}
}

func TestParse_MalformedYAML(t *testing.T) {
	input := `links: [`
	_, err := config.Parse(strings.NewReader(input))
	if err == nil {
		t.Fatal("expected error for malformed YAML, got nil")
	}
}

func TestParse_TildeExpansion(t *testing.T) {
	input := `
links:
  - src: shell/.zshrc
    dst: ~/.zshrc
`
	cfg, err := config.Parse(strings.NewReader(input))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	home, _ := os.UserHomeDir()
	if cfg.Links[0].Dst == "~/.zshrc" {
		t.Error("tilde was not expanded")
	}
	if cfg.Links[0].Dst != filepath.Join(home, ".zshrc") {
		t.Errorf("expected %s, got %s", filepath.Join(home, ".zshrc"), cfg.Links[0].Dst)
	}
}
