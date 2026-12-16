function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <Link to="/" className="site-title">
            <DevConnectLogo size="nav" loop={false} idleFlicker={false} />
          </Link>
          <p>
            A little more signal.
            <br />A lot more good company.
          </p>
        </div>
        <div className="footer-links">
          <Link to="/search">Discover</Link>
          <Link to="/dashboard">Your dashboard</Link>
          <Link to="/contact">Get in touch</Link>
        </div>
        <div className="footer-note">
          <span className="eyebrow">Made for builders</span>
        </div>
      </div>
      <div className="footer-bottom">
        <span>DevConnect community demo · 2026</span>
        <Link to="/signup">
          Find your people <Icon name="arrow" />
        </Link>
      </div>
    </footer>
  );
}