package netbird

import (
	"context"
	"errors"
	"os"
	"testing"
)

type profileServiceFake struct {
	profiles []Profile
	err      error
	add      string
}

func (f profileServiceFake) Profiles(context.Context) ([]Profile, error)       { return f.profiles, f.err }
func (f profileServiceFake) AddProfile(_ context.Context, name string) error   { return f.err }
func (profileServiceFake) SelectProfile(context.Context, string) error         { return nil }
func (profileServiceFake) RenameProfile(context.Context, string, string) error { return nil }
func (profileServiceFake) RemoveProfile(context.Context, string) error         { return nil }
func (profileServiceFake) Connect(context.Context, ConnectOptions) error       { return nil }
func (profileServiceFake) Disconnect(context.Context) error                    { return nil }

func TestProfileListFallsBackWhenWrapperConfigIsMissing(t *testing.T) {
	svc := NewProfileService(profileServiceFake{profiles: []Profile{{ID: "8fc1e234", Name: "default", Active: true, Default: true}}}, NewProfileConfigStore(t.TempDir()))
	profiles, err := svc.List(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if len(profiles) != 1 || profiles[0].Source != "config-fallback" || !profiles[0].Metadata.Default {
		t.Fatalf("unexpected fallback profile: %#v", profiles)
	}
	if err := svc.Delete(context.Background(), "8fc1e234"); err == nil {
		t.Fatal("default profile deletion was not rejected")
	}
}

func TestProfileReadFailureDoesNotInventDefault(t *testing.T) {
	svc := NewProfileService(profileServiceFake{err: errors.New("setup_key=secret invalid")}, NewProfileConfigStore(t.TempDir()))
	if profiles, err := svc.List(context.Background()); !errors.Is(err, ErrProfilesUnavailable) || profiles != nil {
		t.Fatalf("list: %#v %v", profiles, err)
	}
	for _, id := range []string{"default", "other"} {
		if _, err := svc.Get(context.Background(), id); !errors.Is(err, ErrProfilesUnavailable) {
			t.Fatalf("get %s: %v", id, err)
		}
	}
}

func TestEmptyProfileListDoesNotInventDefault(t *testing.T) {
	svc := NewProfileService(profileServiceFake{}, NewProfileConfigStore(t.TempDir()))
	profiles, err := svc.List(context.Background())
	if err != nil || len(profiles) != 0 {
		t.Fatalf("list: %#v %v", profiles, err)
	}
	if _, err := svc.Get(context.Background(), "default"); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("get: %v", err)
	}
}

func TestDefaultProfileCannotBeCreated(t *testing.T) {
	svc := NewProfileService(profileServiceFake{}, NewProfileConfigStore(t.TempDir()))
	if _, err := svc.Create(context.Background(), ProfileCreate{Name: "default"}); err == nil {
		t.Fatal("default creation was not rejected")
	}
}

func TestProfileCreateDoesNotPersistASetupKeyWithoutConnecting(t *testing.T) {
	svc := NewProfileService(profileServiceFake{}, NewProfileConfigStore(t.TempDir()))
	if _, err := svc.Create(context.Background(), ProfileCreate{Name: "work", SetupKey: "one-time-key"}); err == nil {
		t.Fatal("accepted a setup key that would be persisted without being used")
	}
}
