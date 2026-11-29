import Avatar from "./Avatar.jsx";
import Icon from "./Icon.jsx";

export default function ProfileSummary({ user, showName = true }) {
  return (
    <section className="profile-summary surface-card">
      <div className="profile-cover" aria-label="Profile cover image">
        <img
          src={user.profileBannerUrl || "/assets/banner1.jpg"}
          alt=""
          fetchPriority="high"
        />
        <span className="profile-cover-shade" />
        <span className="profile-cover-tag">
          <Icon name="spark" />
          Developer profile
        </span>
      </div>
      <div className="profile-summary-main">
        <div className="profile-summary-portrait">
          <span className="portrait-halo" />
          <Avatar
            className="profile-avatar"
            src={user.avatarUrl || user.githubStats?.avatarUrl}
            name={user.name}
            alt={`${user.name}'s profile`}
          />
        </div>
        <div className="profile-summary-top">
          <span className="profile-overline">
            {user.githubUsername
              ? `@${user.githubUsername}`
              : "Community member"}
          </span>
          <Icon name="spark" className="profile-spark" />
        </div>
        {showName && <h2 className="profile-name">{user.name}</h2>}
        <div className="profile-summary-content">
          <div>
            <p>
              {user.bio ||
                "No bio yet. Add a few words about what you love to build."}
            </p>
          </div>
          <div className="profile-skills">
            <h3>Skills and interests</h3>
            {user.skills?.length ? (
              <ul className="skills">
                {user.skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">No skills listed yet.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
