package netbird

import (
	"context"
	"errors"
	"reflect"
	"testing"
	"time"
)

type testBinaryPath string

func (p testBinaryPath) Path(context.Context) string { return string(p) }

type recordingRunner struct {
	args     []string
	deadline bool
	err      error
}

func (r *recordingRunner) Run(ctx context.Context, binary string, args ...string) ([]byte, error) {
	r.args = append([]string{binary}, args...)
	_, r.deadline = ctx.Deadline()
	return []byte("sensitive output"), r.err
}
func TestProfileConnectorUsesOfficialCLI(t *testing.T) {
	runner := &recordingRunner{}
	c := &ProfileConnector{manager: testBinaryPath("/netbird"), runner: runner, address: "unix:///daemon.sock", timeout: time.Second}
	err := c.ConnectProfile(context.Background(), "work", ProfileSettings{ManagementURL: "https://example.com"})
	if err != nil {
		t.Fatal(err)
	}
	want := []string{"/netbird", "--daemon-addr", "unix:///daemon.sock", "--management-url", "https://example.com", "up", "--no-browser", "--profile", "work"}
	if !reflect.DeepEqual(runner.args, want) || !runner.deadline {
		t.Fatalf("unexpected invocation: %v, deadline=%v", runner.args, runner.deadline)
	}
	runner.err = errors.New("sensitive output")
	if err = c.ConnectProfile(context.Background(), "work", ProfileSettings{ManagementURL: "https://example.com"}); err == nil || err.Error() != "NetBird CLI connection failed" {
		t.Fatalf("unsafe error: %v", err)
	}
}

type recordingConnector struct {
	settings ProfileSettings
	called   bool
}

func (c *recordingConnector) ConnectProfile(_ context.Context, _ string, settings ProfileSettings) error {
	c.called = true
	c.settings = settings
	return nil
}
func TestSavedProfileSettingsReachConnector(t *testing.T) {
	ctx := context.Background()
	store := NewProfileConfigStore(t.TempDir())
	connector := &recordingConnector{}
	svc := NewProfileService(profileServiceFake{profiles: []Profile{{ID: "work", Name: "work", Active: true}}}, store, connector)
	config := ProfileSettings{Name: "work", ManagementURL: "https://example.com"}
	result, err := svc.Update(ctx, "work", ProfileUpdate{Config: config})
	if err != nil || result["restartRequired"] != true {
		t.Fatalf("save: %v, %v", result, err)
	}
	if connector.called {
		t.Fatal("saving unexpectedly connected")
	}
	if err := svc.Connect(ctx, "work"); err != nil {
		t.Fatal(err)
	}
	if !connector.called || connector.settings.ManagementURL != config.ManagementURL {
		t.Fatalf("settings not applied: %#v", connector)
	}
	config.MTU = 1400
	if _, err := svc.Update(ctx, "work", ProfileUpdate{Config: config}); err == nil {
		t.Fatal("unsupported setting accepted")
	}
	if err := svc.SetSecret("work", "preshared-key", "secret"); err == nil {
		t.Fatal("unsupported secret accepted")
	}
}
