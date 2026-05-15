package cmd

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/riley-rangel/pendulo/internal/config"
	"github.com/riley-rangel/pendulo/internal/git"
	"github.com/riley-rangel/pendulo/internal/state"
	"github.com/riley-rangel/pendulo/internal/symlink"
)

type SyncArgs struct {
	URL        string
	PenduloDir string
	Down       bool
	Up         bool
}

func Sync(args SyncArgs) error {
	st, err := state.Load(args.PenduloDir)
	if err != nil {
		return fmt.Errorf("loading state: %w", err)
	}

	repoPath := filepath.Join(args.PenduloDir, "repo")

	switch {
	case args.URL != "":
		if err := git.Clone(args.URL, repoPath); err != nil {
			return fmt.Errorf("cloning repository: %w", err)
		}
		st.RepoURL = args.URL
		st.RepoPath = repoPath
		if err := state.Save(st, args.PenduloDir); err != nil {
			return fmt.Errorf("saving state: %w", err)
		}

	case args.Down:
		if st.RepoURL == "" {
			return fmt.Errorf("no repository configured; run: pendulo sync <url>")
		}
		if err := git.Pull(repoPath); err != nil {
			return fmt.Errorf("pulling changes: %w", err)
		}

	case args.Up:
		if st.RepoURL == "" {
			return fmt.Errorf("no repository configured; run: pendulo sync <url>")
		}
		if err := git.Push(repoPath); err != nil {
			return fmt.Errorf("pushing changes: %w", err)
		}

	default:
		if st.RepoURL == "" {
			return fmt.Errorf("no repository configured; run: pendulo sync <url>")
		}
		if err := git.Pull(repoPath); err != nil {
			return fmt.Errorf("pulling changes: %w", err)
		}
		if err := git.Push(repoPath); err != nil {
			return fmt.Errorf("pushing changes: %w", err)
		}
	}

	cfg, err := loadConfig(repoPath)
	if err != nil {
		return err
	}

	for _, link := range cfg.Links {
		src := filepath.Join(repoPath, link.Src)
		if err := symlink.Apply(src, link.Dst); err != nil {
			return fmt.Errorf("symlinking %s -> %s: %w", link.Src, link.Dst, err)
		}
	}

	return nil
}

func SyncStatus(args SyncArgs) (git.RepoStatus, error) {
	st, err := state.Load(args.PenduloDir)
	if err != nil {
		return git.RepoStatus{}, fmt.Errorf("loading state: %w", err)
	}
	if st.RepoURL == "" {
		return git.RepoStatus{}, fmt.Errorf("no repository configured; run: pendulo sync <url>")
	}
	return git.Status(filepath.Join(args.PenduloDir, "repo"))
}

func loadConfig(repoPath string) (*config.Config, error) {
	f, err := os.Open(filepath.Join(repoPath, "pendulo.yaml"))
	if err != nil {
		return nil, fmt.Errorf("opening pendulo.yaml: %w", err)
	}
	defer f.Close()

	cfg, err := config.Parse(f)
	if err != nil {
		return nil, fmt.Errorf("parsing pendulo.yaml: %w", err)
	}
	return cfg, nil
}
