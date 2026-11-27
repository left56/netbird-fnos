package netbird

import (
	"context"
	"errors"
	"time"
)

// ProfileConnector invokes the official CLI against the package daemon.
// CLI output is deliberately discarded because it may contain credentials.
type ProfileConnector struct {
	manager interface{ Path(context.Context) string }
	runner  Runner
	address string
	timeout time.Duration
}

func NewProfileConnector(manager *BinaryManager, runner Runner, address string, timeout time.Duration) *ProfileConnector {
	return &ProfileConnector{manager: manager, runner: runner, address: address, timeout: timeout}
}

func (c *ProfileConnector) ConnectProfile(ctx context.Context, id string, settings ProfileSettings) error {
	if !safeValue(id) || !safeValue(settings.ManagementURL) {
		return errors.New("invalid management URL")
	}
	ctx, cancel := context.WithTimeout(ctx, c.timeout)
	defer cancel()
	path := c.manager.Path(ctx)
	if path == "" {
		return errors.New("NetBird CLI unavailable")
	}
	_, err := c.runner.Run(ctx, path, "--daemon-addr", c.address, "--management-url", settings.ManagementURL, "up", "--no-browser", "--profile", id)
	if err != nil {
		return errors.New("NetBird CLI connection failed")
	}
	return nil
}
