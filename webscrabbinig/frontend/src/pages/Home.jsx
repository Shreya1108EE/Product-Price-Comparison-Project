import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function Home() {
  const [term, setTerm] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (term.trim()) {
      navigate(`/search?q=${term}`);
    }
  };

  return (
    <div className="hero-section">
      <h1 className="hero-title">Find the Best Price</h1>
      <p className="hero-subtitle">
        Track prices across Amazon, Snapdeal, and Croma in one click.
      </p>
      
      <form onSubmit={handleSearch} className="search-form">
        <input 
          type="text" 
          className="search-input"
          placeholder="Search for iPhone 15, Shoes, etc..." 
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <button type="submit" className="search-btn">Search</button>
      </form>
    </div>
  );
}

export default Home;