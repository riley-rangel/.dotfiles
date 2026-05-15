package config

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"

	"gopkg.in/yaml.v3"
)

type Link struct {
	Src string `yaml:"src"`
	Dst string `yaml:"dst"`
}

type Config struct {
	Links []Link `yaml:"links"`
}

func Parse(r io.Reader) (*Config, error) {
	var cfg Config
	if err := yaml.NewDecoder(r).Decode(&cfg); err != nil {
		return nil, fmt.Errorf("invalid config: %w", err)
	}

	if len(cfg.Links) == 0 {
		return nil, fmt.Errorf("config must define at least one link")
	}

	home, err := os.UserHomeDir()
	if err != nil {
		return nil, fmt.Errorf("cannot determine home directory: %w", err)
	}

	for i, link := range cfg.Links {
		if link.Src == "" {
			return nil, fmt.Errorf("link %d: src is required", i)
		}
		if link.Dst == "" {
			return nil, fmt.Errorf("link %d: dst is required", i)
		}
		if filepath.IsAbs(link.Src) {
			return nil, fmt.Errorf("link %d: src must be a relative path, got %q", i, link.Src)
		}
		if strings.HasPrefix(link.Dst, "~/") {
			cfg.Links[i].Dst = filepath.Join(home, link.Dst[2:])
		}
	}

	return &cfg, nil
}
