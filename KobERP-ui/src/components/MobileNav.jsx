const MobileNav = ({ isOpen, onToggle }) => {
  return (
    <>
      <button
        onClick={onToggle}
        className="mobile-nav-trigger"
      >
        <svg className="mobile-nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {isOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>

      {isOpen && (
        <div className="mobile-nav-layer">
          <div className="mobile-nav-backdrop" onClick={onToggle}></div>
          <div className="mobile-nav-panel">
            <div className="mobile-nav-panel__header">
              <h2 className="mobile-nav-panel__title">Menu</h2>
              <button onClick={onToggle} className="mobile-nav-close">
                <svg className="mobile-nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <nav className="mobile-nav-panel__nav">
              <a href="#" className="mobile-nav-link">Dashboard</a>
              <a href="#" className="mobile-nav-link">Documents</a>
              <a href="#" className="mobile-nav-link">Reports</a>
              <a href="#" className="mobile-nav-link">Settings</a>
            </nav>
          </div>
        </div>
      )}
    </>
  );
};

export default MobileNav;