function FeaturedCard({ user }) {
  return (
    <article className="featured-card surface-card">
      <div className="featured-card-cover">
        <img
          src={user.profileBannerUrl || "/assets/banner1.jpg"}
          alt=""
          loading="lazy"
        />
        <span />
      </div>
      <div className="featured-card-top">
        <Avatar
          className="avatar-image"
          src={user.avatarUrl || user.githubStats?.avatarUrl}
          name={user.name}
          alt={`${user.name}'s profile`}
        />
        <span className="featured-label">Developer profile</span>
      </div>
      <div className="featured-card-copy">
        <h3>
          <Link to={`/profile/${user.id}`}>{user.name}</Link>
        </h3>
        <p>{user.bio || "A member of the DevConnect community."}</p>
        <ul className="skills">
          {user.skills?.slice(0, 3).map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
      </div>
      <div className="featured-card-bottom">
        {user.githubStats ? (
          <span className="stat-pills small">
            <span>
              <strong>{user.githubStats.publicRepos}</strong> repos
            </span>
            <span>
              <strong>{user.githubStats.totalStars}</strong> stars
            </span>
          </span>
        ) : (
          <span className="featured-label">Open to good ideas</span>
        )}
        <Link
          className="icon-link"
          to={`/profile/${user.id}`}
          aria-label={`View ${user.name}'s profile`}
        >
          <Icon name="arrow" />
        </Link>
      </div>
    </article>
  );
}

function PortraitCarousel({ portraits, loading }) {
  const rows = [0, 1, 2]
    .map((rowIndex) => ({
      // Give each row its own profiles; only its decorative loop copy repeats that row.
      people: portraits.filter((_, index) => index % 3 === rowIndex),
      reverse: rowIndex === 1,
      duration: 68 + rowIndex * 7,
    }))
    .filter((row) => row.people.length > 0);

  const renderGroup = (people, rowIndex, clone = false) => (
    <div
      className="portrait-row-group"
      aria-hidden={clone || undefined}
      key={`${rowIndex}-${clone ? "copy" : "main"}`}
    >
      {people.map((person, index) => {
        const tile = (
          <>
            <img
              src={person.avatarUrl}
              alt={clone ? "" : person.name}
              loading="lazy"
            />
            <span className="portrait-tile-name">{person.name}</span>
          </>
        );
        return clone ? (
          <div
            className="portrait-tile"
            key={`${rowIndex}-copy-${index}-${person.id}`}
          >
            {tile}
          </div>
        ) : (
          <Link
            className="portrait-tile"
            to={`/profile/${person.id}`}
            key={`${rowIndex}-${index}-${person.id}`}
            aria-label={`View ${person.name}'s profile`}
          >
            {tile}
          </Link>
        );
      })}
    </div>
  );

  return (
    <section
      className="portrait-gallery"
      aria-labelledby="portrait-gallery-title"
    >
      <div className="portrait-gallery-heading">
        <div>
          <p className="eyebrow">Faces of DevConnect</p>
          <h2 id="portrait-gallery-title">
            Good people, <span className="serif-accent">good energy.</span>
          </h2>
        </div>
      </div>
      {loading ? (
        <div className="portrait-loading" role="status">
          Gathering the community portraits&hellip;
        </div>
      ) : portraits.length ? (
        <div
          className="portrait-marquee"
          role="region"
          aria-roledescription="carousel"
          aria-label="Community profile photos"
        >
          {rows.map((row, rowIndex) => (
            <div className="portrait-row-viewport" key={rowIndex}>
              <div
                className={`portrait-row-track${row.reverse ? " is-reverse" : ""}`}
                style={{ "--marquee-duration": `${row.duration}s` }}
              >
                {renderGroup(row.people, rowIndex)}
                {renderGroup(row.people, rowIndex, true)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="portrait-empty">
          Member portraits will appear here when people add a profile photo.
        </div>
      )}
    </section>
  );
}







  return (
    <div className="home-view home-reference-layout">
      <Suspense fallback={<GalaxyHeroFallback />}>
        <GalaxyHero portraits={portraits} />
      </Suspense>

      <Reveal as="section" className="featured-section reference-featured">
        <div className="section-intro">
          <div>
            <p className="eyebrow">A few familiar faces</p>
            <h2>
              Meet our <span className="serif-accent">developers.</span>
            </h2>
          </div>
          <Link className="text-link" to="/search">
            View everyone <Icon name="arrow" />
          </Link>
        </div>
        {error && <Feedback error={error} />}
        {loading ? (
          <div
            className="featured-grid"
            aria-label="Loading featured developers"
          >
            {[0, 1, 2].map((item) => (
              <div key={item} className="featured-card skeleton-card">
                <span className="skeleton-orb" />
                <span className="skeleton-line" />
                <span className="skeleton-line short" />
              </div>
            ))}
          </div>
        ) : users.length ? (
          <div className="featured-grid">
            {users.map((user, index) => (
              <Reveal
                as="div"
                className="featured-card-frame"
                key={user.id}
                delay={index * 0.07}
              >
                <FeaturedCard user={user} />
              </Reveal>
            ))}
          </div>
        ) : (
          !error && (
            <div className="featured-empty surface-card">
              <p className="eyebrow">The first chapter</p>
              <h3>Your people are on their way.</h3>
              <p>Developer profiles will appear here as the community grows.</p>
              <Link className="text-link" to="/search">
                Explore the directory <Icon name="arrow" />
              </Link>
            </div>
          )
        )}
      </Reveal>

      <PortraitCarousel portraits={portraits} loading={portraitLoading} />

      <Reveal as="section" className="community-cta surface-card">
        <div className="contact-invite">
          <p className="eyebrow">Have a project in mind?</p>
          <p>Tell us what you are building and who you hope to meet.</p>
          <Link className="text-link" to="/contact">
            Contact us <Icon name="arrow" />
          </Link>
        </div>
        <div className="join-invite">
          <p className="eyebrow">Let's start</p>
          <h2>
            Join the
            <br />
            <span className="serif-accent">community.</span>
          </h2>
          <Link className="button-primary" to="/signup">
            Create your profile <Icon name="arrow" />
          </Link>
        </div>
      </Reveal>
    </div>
  );