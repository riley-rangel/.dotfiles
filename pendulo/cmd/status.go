package cmd

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/riley-rangel/pendulo/internal/state"
	"github.com/riley-rangel/pendulo/internal/symlink"
)

func Status(penduloDir string) (string, error) {
	st, err := state.Load(penduloDir)
	if err != nil {
		return "", fmt.Errorf("loading state: %w", err)
	}
	if st.RepoURL == "" {
		return "", fmt.Errorf("no repository configured; run: pendulo sync <url>")
	}

	var b strings.Builder
	fmt.Fprintf(&b, "repository: %s\n", st.RepoURL)

	cfg, err := loadConfig(st.RepoPath)
	if err != nil {
		return "", err
	}

	fmt.Fprintf(&b, "links:\n")
	for _, link := range cfg.Links {
		src := filepath.Join(st.RepoPath, link.Src)
		ok := symlink.Verify(src, link.Dst)
		status := "ok"
		if !ok {
			if _, err := os.Lstat(link.Dst); err != nil {
				status = "missing"
			} else {
				status = "conflict"
			}
		}
		fmt.Fprintf(&b, "  %s -> %s [%s]\n", link.Dst, src, status)
	}

	return b.String(), nil
}
