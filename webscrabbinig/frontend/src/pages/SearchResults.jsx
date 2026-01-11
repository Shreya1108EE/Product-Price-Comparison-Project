import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

function SearchResults() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        const res = await fetch('http://localhost:3000/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productName: query }),
        });
        const data = await res.json();
        setResults(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (query) fetchResults();
  }, [query]);

  // Use the handleTrack logic from previous discussions if needed
  const handleTrack = (item) => {
      alert(`Tracking feature coming soon for ${item.title}`);
      // Connect backend /api/track logic here
  };

  return (
    <div className="app-container">
      <h2 style={{ marginBottom: '1.5rem', fontWeight: '700' }}>
        Best deals for "<span style={{color: 'var(--primary)'}}>{query}</span>"
      </h2>
      
      {loading && (
        <div className="loading-container">
           <h3>🔍 Scanning Stores...</h3>
           <p>Checking Amazon, Snapdeal, and Croma</p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="results-grid">
          {results.map((item, index) => (
            <div key={index} className="product-card">
              <div className="card-image-container">
                <img src={item.image} alt={item.title} className="product-img" />
              </div>
              
              <div className="card-body">
                <div className="product-platform">
                  <span className={`platform-badge ${item.platform.toLowerCase()}`}>
                    {item.platform}
                  </span>
                </div>
                
                <a href={item.link} target="_blank" rel="noreferrer" className="product-title">
                  {item.title}
                </a>

                <div className="card-footer">
                  <span className="price-tag">₹{item.price.toLocaleString()}</span>
                  <div>
                    <a href={item.link} target="_blank" rel="noreferrer" className="btn-buy">
                      Buy
                    </a>
                    <button onClick={() => handleTrack(item)} className="btn-track">
                      🔔
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {!loading && results.length === 0 && (
         <div className="loading-container">
            <h3>😕 No products found</h3>
            <p>Try searching for a simpler keyword.</p>
         </div>
      )}
    </div>
  );
}

export default SearchResults;