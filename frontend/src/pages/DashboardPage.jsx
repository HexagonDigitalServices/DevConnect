import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import Avatar from "../components/Avatar.jsx";
import Feedback from "../components/Feedback.jsx";
import Icon from "../components/Icon.jsx";
import ProfileSummary from "../components/ProfileSummary.jsx";

const imageAccept =
  ".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif";
const imageExtensions = /\.(jpe?g|png|webp|avif)$/i;
const banners = Array.from({ length: 6 }, (_value, index) => ({
  url: `/assets/banner${index + 1}.jpg`,
  number: index + 1,
}));

function isSupportedImage(file) {
  return (
    ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
      file.type,
    ) || imageExtensions.test(file.name)
  );
}

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [photoMessage, setPhotoMessage] = useState("");
  const [bannerBusy, setBannerBusy] = useState(false);
  const [bannerError, setBannerError] = useState("");
  const [bannerMessage, setBannerMessage] = useState("");
  const [githubUsername, setGithubUsername] = useState("");
  const [githubBusy, setGithubBusy] = useState("");
  const [githubError, setGithubError] = useState("");
  const [githubMessage, setGithubMessage] = useState("");

  useEffect(() => {
    api("/users/me/dashboard")
      .then((data) => {
        setUser(data.user);
        setGithubUsername(data.user.githubUsername || "");
      })
      .catch((err) => setLoadError(err.message));
  }, []);

  const updateUser = (updates) =>
    setUser((current) => ({ ...current, ...updates }));

  async function save(event) {
    event.preventDefault();
    setProfileError("");
    setProfileMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const data = await api("/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: form.get("name"),
          bio: form.get("bio"),
          skills: form
            .get("skills")
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean),
        }),
      });
      setUser(data.user);
      setProfileMessage("Profile saved.");
    } catch (err) {
      setProfileError(err.message);
    }
  }

  async function uploadPhoto(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!isSupportedImage(file))
      return setPhotoError("Choose a JPEG, PNG, WebP, or AVIF image.");
    if (file.size > 5 * 1024 * 1024)
      return setPhotoError("Choose an image smaller than 5 MB.");
    setPhotoBusy(true);
    setPhotoError("");
    setPhotoMessage("");
    const body = new FormData();
    body.append("avatar", file);
    try {
      const result = await api("/users/me/avatar", { method: "POST", body });
      updateUser(result.user);
      setPhotoMessage("Your profile photo has been updated.");
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function removePhoto() {
    setPhotoBusy(true);
    setPhotoError("");
    setPhotoMessage("");
    try {
      const result = await api("/users/me/avatar", { method: "DELETE" });
      updateUser(result.user);
      setPhotoMessage(
        "Uploaded photo removed. Your GitHub photo or initials will show instead.",
      );
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function chooseBanner(url) {
    setBannerBusy(true);
    setBannerError("");
    setBannerMessage("");
    try {
      const result = await api("/users/me", {
        method: "PATCH",
        body: JSON.stringify({ profileBannerUrl: url }),
      });
      updateUser(result.user);
      setBannerMessage("Profile banner updated.");
    } catch (err) {
      setBannerError(err.message);
    } finally {
      setBannerBusy(false);
    }
  }

  async function uploadBanner(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!isSupportedImage(file)) {
      setBannerError("Choose a JPEG, PNG, WebP, or AVIF image.");
      setBannerMessage("");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setBannerError("Choose a banner image smaller than 5 MB.");
      setBannerMessage("");
      return;
    }
    setBannerBusy(true);
    setBannerError("");
    setBannerMessage("Uploading cover image...");
    const body = new FormData();
    body.append("banner", file);
    try {
      const result = await api("/users/me/banner", { method: "POST", body });
      updateUser(result.user);
      setBannerMessage("Your custom banner is live.");
    } catch (err) {
      setBannerMessage("");
      setBannerError(err.message);
    } finally {
      setBannerBusy(false);
    }
  }

  async function updateGitHub(action) {
    setGithubBusy(action);
    setGithubError("");
    setGithubMessage("");
    try {
      const result =
        action === "disconnect"
          ? await api("/github/disconnect", { method: "DELETE" })
          : await api(`/github/${action}`, {
              method: "POST",
              ...(action === "connect"
                ? { body: JSON.stringify({ username: githubUsername }) }
                : {}),
            });
      updateUser(result);
      setGithubUsername(result.githubUsername || "");
      setGithubMessage(
        action === "disconnect"
          ? "GitHub disconnected."
          : action === "refresh"
            ? "GitHub stats refreshed."
            : "GitHub connected.",
      );
    } catch (err) {
      setGithubError(err.message);
    } finally {
      setGithubBusy("");
    }
  }

  if (loadError)
    return (
      <section className="dashboard-view">
        <p className="eyebrow">Your studio</p>
        <h1>Dashboard</h1>
        <Feedback error={loadError} />
        <p>
          <Link to="/login">Log in</Link> to view your dashboard.
        </p>
      </section>
    );
  if (!user) return <p>Loading dashboard...</p>;

  return (
    <section className="dashboard-view">
      <p className="eyebrow">Your studio</p>
      <h1>
        Welcome, {user.name.split(" ")[0]}
        <span className="serif-accent">.</span>
      </h1>
      <p className="page-intro">
        Keep your developer profile current and show the work you’re proud of.
      </p>
      <ProfileSummary user={user} />

      <section
        className="photo-editor surface-card"
        aria-labelledby="photo-editor-title"
      >
        <Avatar
          className="photo-editor-avatar"
          src={user.avatarUrl || user.githubStats?.avatarUrl}
          name={user.name}
          alt={`${user.name}'s current profile photo`}
        />
        <div className="photo-editor-copy">
          <p className="eyebrow">Your portrait</p>
          <h2 id="photo-editor-title">A face to remember.</h2>
          <p>
            Choose a clear square photo. It appears on your public profile and
            in developer search.
          </p>
          <div className="photo-editor-actions">
            <label className="photo-picker">
              <Icon name="upload" />
              {photoBusy ? "Uploading..." : "Choose a photo"}
              <input
                type="file"
                accept={imageAccept}
                onChange={uploadPhoto}
                disabled={photoBusy}
              />
            </label>
            {user.avatarUrl && (
              <button
                className="photo-remove-button"
                type="button"
                onClick={removePhoto}
                disabled={photoBusy}
              >
                <Icon name="trash" />
                Remove uploaded photo
              </button>
            )}
            <span className="photo-limit">
              JPG, PNG, WebP or AVIF · up to 5 MB
            </span>
          </div>
          <Feedback error={photoError} message={photoMessage} />
        </div>
      </section>

      <section
        className="banner-editor surface-card"
        aria-labelledby="banner-editor-title"
      >
        <div className="banner-editor-heading">
          <div>
            <p className="eyebrow">Make it yours</p>
            <h2 id="banner-editor-title">Profile cover</h2>
            <p>
              Choose one of the six DevConnect covers or upload your own image.
            </p>
          </div>
          <label className="banner-upload-button">
            <Icon name="upload" />
            Upload a cover
            <input
              type="file"
              accept={imageAccept}
              onChange={uploadBanner}
              disabled={bannerBusy}
            />
          </label>
        </div>
        <div
          className="banner-options"
          role="group"
          aria-label="Choose a profile banner"
        >
          {banners.map((banner) => (
            <button
              className={`banner-option${user.profileBannerUrl === banner.url ? " selected" : ""}`}
              type="button"
              aria-pressed={user.profileBannerUrl === banner.url}
              aria-label={`Choose DevConnect banner ${banner.number}`}
              disabled={bannerBusy}
              onClick={() => chooseBanner(banner.url)}
              key={banner.url}
            >
              <img src={banner.url} alt="" loading="lazy" />
              <span className="banner-option-check">
                <Icon name="check" />
              </span>
              <span className="banner-option-label">
                Cover {String(banner.number).padStart(2, "0")}
              </span>
            </button>
          ))}
        </div>
        <p className="banner-upload-hint">
          JPG, PNG, WebP or AVIF · up to 5 MB
        </p>
        <Feedback error={bannerError} message={bannerMessage} />
      </section>

      <div className="dashboard-grid">
        <section className="surface-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Profile details</p>
              <h2>Edit profile</h2>
            </div>
          </div>
          <form className="form" onSubmit={save}>
            <label>
              <span className="form-label">
                <Icon name="user" />
                Name
              </span>
              <input
                name="name"
                autoComplete="name"
                defaultValue={user.name}
                required
              />
            </label>
            <label>
              <span className="form-label">
                <Icon name="message" />
                Bio
              </span>
              <textarea name="bio" rows="3" defaultValue={user.bio} />
            </label>
            <label>
              <span className="form-label">
                <Icon name="code" />
                Skills, separated by commas
              </span>
              <input name="skills" defaultValue={user.skills.join(", ")} />
            </label>
            <button type="submit">
              <Icon name="save" />
              Save profile
            </button>
          </form>
          <Feedback error={profileError} message={profileMessage} />
        </section>

        <section
          className="github-connect surface-card"
          aria-labelledby="github-connect-title"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Public profile data</p>
              <h2 id="github-connect-title">
                <Icon name="github" /> GitHub connection
              </h2>
            </div>
            <span className="status-chip">
              <span className="status-dot" />
              {user.githubUsername
                ? `@${user.githubUsername}`
                : "Not connected"}
            </span>
          </div>
          <p className="muted">
            Share a username to show your public repositories and activity on
            your profile. This demo does not verify account ownership.
          </p>
          {!user.githubUsername && (
            <label>
              GitHub username
              <input
                name="githubUsername"
                autoComplete="off"
                value={githubUsername}
                onChange={(event) => setGithubUsername(event.target.value)}
                placeholder="e.g. octocat"
                maxLength="39"
              />
            </label>
          )}
          <div className="button-row">
            {!user.githubUsername ? (
              <button
                type="button"
                disabled={githubBusy !== "" || !githubUsername.trim()}
                onClick={() => updateGitHub("connect")}
              >
                <Icon name="github" />
                {githubBusy === "connect" ? "Connecting..." : "Connect GitHub"}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={githubBusy !== ""}
                  onClick={() => updateGitHub("refresh")}
                >
                  <Icon name="refresh" />
                  {githubBusy === "refresh" ? "Refreshing..." : "Refresh stats"}
                </button>
                <button
                  type="button"
                  className="button-quiet"
                  disabled={githubBusy !== ""}
                  onClick={() => updateGitHub("disconnect")}
                >
                  {githubBusy === "disconnect"
                    ? "Disconnecting..."
                    : "Disconnect"}
                </button>
              </>
            )}
          </div>
          {user.githubStats?.fetchedAt && (
            <p className="fine-print">
              Last updated{" "}
              {new Date(user.githubStats.fetchedAt).toLocaleString()}
            </p>
          )}
          <Feedback error={githubError} message={githubMessage} />
        </section>
      </div>
      <p className="profile-link-row">
        <Link to={`/profile/${user.id}`}>
          View public profile <span aria-hidden="true">↗</span>
        </Link>
      </p>
    </section>
  );
}
