import { Link } from 'react-router-dom';

function Navbar() {
  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">
        📉 PriceScout
      </Link>
      <div style={{ display: 'flex', gap: '20px' }}>
        <Link to="/" style={{ textDecoration: 'none', color: 'var(--text-muted)', fontWeight: '500' }}>
          Search
        </Link>
        <Link to="#" style={{ textDecoration: 'none', color: 'var(--text-muted)', fontWeight: '500' }}>
          My Alerts
        </Link>
      </div>
    </nav>
  );
}
export default Navbar;