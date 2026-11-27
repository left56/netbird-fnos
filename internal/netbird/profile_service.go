package netbird

import (
	"context"
	"errors"
	"net/url"
	"os"
	"reflect"
	"strings"
)

var ErrProfilesUnavailable = errors.New("profile daemon unavailable")

type ProfileRuntime struct {
	Active    bool `json:"active"`
	Connected bool `json:"connected"`
}
type ProfileDetail struct {
	Metadata              Profile         `json:"metadata"`
	Config                ProfileSettings `json:"config"`
	Runtime               ProfileRuntime  `json:"runtime"`
	Source                string          `json:"source"`
	Capabilities          Capabilities    `json:"capabilities"`
	RestartRequired       bool            `json:"restartRequired"`
	RestartRequiredFields []string        `json:"restartRequiredFields"`
}
type ProfileCreate struct {
	Name   string          `json:"name"`
	Config ProfileSettings `json:"config"`
	// ManagementURL is accepted for compatibility with the original create
	// form. New callers should use config.managementURL.
	ManagementURL      string `json:"managementURL,omitempty"`
	SetupKey           string `json:"setupKey"`
	PresharedKey       string `json:"presharedKey"`
	SelectAfterCreate  bool   `json:"selectAfterCreate"`
	ConnectAfterCreate bool   `json:"connectAfterCreate"`
}
type ProfileUpdate struct {
	Config ProfileSettings `json:"config"`
}
type ProfileCLI interface {
	Profiles(context.Context) ([]Profile, error)
	AddProfile(context.Context, string) error
	SelectProfile(context.Context, string) error
	RenameProfile(context.Context, string, string) error
	RemoveProfile(context.Context, string) error
	Connect(context.Context, ConnectOptions) error
	Disconnect(context.Context) error
}
type ProfileService struct {
	cli       ProfileCLI
	store     *ProfileConfigStore
	connector interface {
		ConnectProfile(context.Context, string, ProfileSettings) error
	}
}

func NewProfileService(cli ProfileCLI, store *ProfileConfigStore, connectors ...interface {
	ConnectProfile(context.Context, string, ProfileSettings) error
}) *ProfileService {
	s := &ProfileService{cli: cli, store: store}
	if len(connectors) > 0 {
		s.connector = connectors[0]
	}
	return s
}

func validManagementURL(value string) bool {
	if value == "" {
		return true
	}
	u, err := url.Parse(value)
	return err == nil && (u.Scheme == "https" || u.Scheme == "http") && u.Host != "" && u.User == nil && u.Fragment == "" && u.RawQuery == ""
}
func (s *ProfileService) List(ctx context.Context) ([]ProfileDetail, error) {
	ps, e := s.cli.Profiles(ctx)
	if e != nil {
		return nil, ErrProfilesUnavailable
	}
	out := make([]ProfileDetail, 0, len(ps))
	for _, p := range ps {
		d, e := s.detail(p)
		if e != nil {
			return nil, e
		}
		out = append(out, d)
	}
	return out, nil
}
func (s *ProfileService) Get(ctx context.Context, id string) (ProfileDetail, error) {
	ps, e := s.cli.Profiles(ctx)
	if e != nil {
		return ProfileDetail{}, ErrProfilesUnavailable
	}
	for _, p := range ps {
		if p.ID == id {
			return s.detail(p)
		}
	}
	return ProfileDetail{}, os.ErrNotExist
}
func (s *ProfileService) detail(p Profile) (ProfileDetail, error) {
	c, e := s.store.Get(p.ID)
	source := "cli"
	if errors.Is(e, os.ErrNotExist) {
		// NetBird owns its profile files. The wrapper only persists the
		// whitelist UI settings it manages, so a CLI-discovered profile is
		// valid before it has ever been edited in this UI.
		c = ProfileSettings{Name: p.Name}
		source = "config-fallback"
	} else if e != nil {
		return ProfileDetail{}, e
	}
	p.Name = first(c.Name, p.Name)
	p.Default = p.Default || strings.EqualFold(p.Name, "default")
	return ProfileDetail{Metadata: p, Config: c, Runtime: ProfileRuntime{Active: p.Active, Connected: p.Connected}, Source: source, Capabilities: Capabilities{Profiles: true}}, nil
}
func (s *ProfileService) Create(ctx context.Context, in ProfileCreate) (ProfileDetail, error) {
	if !safeValue(in.Name) {
		return ProfileDetail{}, errors.New("invalid profile name")
	}
	if strings.EqualFold(in.Name, "default") {
		return ProfileDetail{}, errors.New("default profile already exists")
	}
	if in.Config.ManagementURL == "" {
		in.Config.ManagementURL = in.ManagementURL
	}
	if in.PresharedKey != "" {
		return ProfileDetail{}, errors.New("preshared key is not supported")
	}
	if !validManagementURL(in.Config.ManagementURL) {
		return ProfileDetail{}, errors.New("invalid management URL")
	}
	supported := ProfileSettings{ManagementURL: in.Config.ManagementURL, Name: in.Config.Name}
	if !reflect.DeepEqual(in.Config, supported) {
		return ProfileDetail{}, errors.New("unsupported profile setting")
	}
	if in.SetupKey != "" && !in.ConnectAfterCreate {
		return ProfileDetail{}, errors.New("setup key requires connecting after creation")
	}
	all, e := s.cli.Profiles(ctx)
	if e != nil {
		return ProfileDetail{}, ErrProfilesUnavailable
	}
	for _, p := range all {
		if strings.EqualFold(p.Name, in.Name) {
			return ProfileDetail{}, errors.New("profile name already exists")
		}
	}
	if e = s.cli.AddProfile(ctx, in.Name); e != nil {
		return ProfileDetail{}, e
	}
	all, e = s.cli.Profiles(ctx)
	if e != nil {
		return ProfileDetail{}, ErrProfilesUnavailable
	}
	var p Profile
	for _, v := range all {
		if v.Name == in.Name {
			p = v
		}
	}
	if p.ID == "" {
		return ProfileDetail{}, errors.New("created profile not found")
	}
	in.Config.Name = in.Name
	if e = s.store.Put(p.ID, in.Config); e != nil {
		return ProfileDetail{}, e
	}

	if in.SelectAfterCreate {
		if e = s.Select(ctx, p.ID); e != nil {
			return ProfileDetail{}, e
		}
	}
	if in.ConnectAfterCreate {
		if !in.SelectAfterCreate {
			if e = s.Select(ctx, p.ID); e != nil {
				return ProfileDetail{}, e
			}
		}
		if in.SetupKey == "" && in.Config.ManagementURL != "" {
			if s.connector == nil {
				return ProfileDetail{}, errors.New("profile settings cannot be applied")
			}
			e = s.connector.ConnectProfile(ctx, p.ID, in.Config)
		} else {
			e = s.cli.Connect(ctx, ConnectOptions{ManagementURL: in.Config.ManagementURL, SetupKey: in.SetupKey})
		}
		if e != nil {
			return ProfileDetail{}, e
		}
	}
	return s.Get(ctx, p.ID)
}
func (s *ProfileService) Update(ctx context.Context, id string, in ProfileUpdate) (map[string]any, error) {
	old, e := s.Get(ctx, id)
	if e != nil {
		return nil, e
	}
	if !validManagementURL(in.Config.ManagementURL) || (old.Config.ManagementURL != "" && in.Config.ManagementURL == "") {
		return nil, errors.New("invalid management URL")
	}
	allowed := old.Config
	allowed.ManagementURL = in.Config.ManagementURL
	allowed.SetupKeyConfigured = in.Config.SetupKeyConfigured
	allowed.PresharedKeyConfigured = in.Config.PresharedKeyConfigured
	if !reflect.DeepEqual(allowed, in.Config) {
		return nil, errors.New("unsupported profile setting")
	}
	in.Config.SetupKeyConfigured = old.Config.SetupKeyConfigured
	in.Config.PresharedKeyConfigured = old.Config.PresharedKeyConfigured
	if in.Config.Name == "" {
		in.Config.Name = old.Config.Name
	}
	if e = s.store.Put(id, in.Config); e != nil {
		return nil, e
	}
	changed := []string{}
	if old.Config.ManagementURL != in.Config.ManagementURL {
		changed = append(changed, "managementURL")
	}
	return map[string]any{"changedFields": changed, "restartRequired": len(changed) > 0, "restartRequiredFields": changed}, nil
}
func (s *ProfileService) Select(ctx context.Context, id string) error {
	return s.cli.SelectProfile(ctx, id)
}
func (s *ProfileService) Connect(ctx context.Context, id string) error {
	d, e := s.Get(ctx, id)
	if e != nil {
		return e
	}
	if !d.Runtime.Active {
		if e = s.Select(ctx, id); e != nil {
			return e
		}
	}
	if d.Runtime.Connected {
		return errors.New("profile is already connected")
	}
	if d.Config.ManagementURL != "" {
		if s.connector == nil {
			return errors.New("profile settings cannot be applied")
		}
		return s.connector.ConnectProfile(ctx, id, d.Config)
	}
	return s.cli.Connect(ctx, ConnectOptions{})
}
func (s *ProfileService) Disconnect(ctx context.Context, id string) error {
	d, e := s.Get(ctx, id)
	if e != nil {
		return e
	}
	if !d.Runtime.Active {
		return errors.New("profile is not active")
	}
	return s.cli.Disconnect(ctx)
}
func (s *ProfileService) Rename(ctx context.Context, id, name string) error {
	if !safeValue(name) {
		return errors.New("invalid profile name")
	}
	return s.cli.RenameProfile(ctx, id, name)
}
func (s *ProfileService) Delete(ctx context.Context, id string) error {
	d, e := s.Get(ctx, id)
	if e != nil {
		return e
	}
	if d.Metadata.Default || d.Runtime.Active || d.Runtime.Connected {
		return errors.New("profile cannot be deleted")
	}
	return s.cli.RemoveProfile(ctx, id)
}
func (s *ProfileService) SetSecret(id, kind, value string) error {
	return errors.New("persisting profile secrets is not supported")
}
func (s *ProfileService) ClearSecret(id, kind string) error {
	return errors.New("persisting profile secrets is not supported")
}
func first(a, b string) string {
	if a != "" {
		return a
	}
	return b
}
