import React, { useState, useEffect } from 'react';

export default function CryptoNews() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const response = await fetch('https://newsdata.io/api/1/news?apikey=pub_fd89d01764a344a5859cc218a8801622&q=crypto&language=en');
        const data = await response.json();
        if (data.status === 'success') {
          setNews(data.results.slice(0, 5)); // Display top 5 latest news articles
        } else {
          setError(data.message || 'Failed to fetch news');
        }
      } catch (err) {
        setError(err.message || 'An error occurred while fetching news');
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, []);

  return (
    <div className="bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 mt-8">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">campaign</span>
            Live Crypto News & Alerts
          </h4>
          <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mt-1">
            Real-time market updates, protocol alerts, and global crypto news.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-success"></span>
          </span>
          <span className="text-xs font-semibold text-success">Live Stream</span>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center items-center py-12">
          <span className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin inline-block dark:border-white/10 dark:border-t-white"></span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-error/10 text-error rounded-xl text-sm border border-error/20 flex items-center gap-3">
          <span className="material-symbols-outlined">error</span>
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {news.length > 0 ? (
            news.map((article, idx) => (
              <a 
                key={article.article_id || idx}
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group block p-4 bg-surface-container-low dark:bg-white/5 rounded-xl border border-border/40 dark:border-white/5 hover:border-primary/50 hover:bg-surface transition-all overflow-hidden"
              >
                <div className="flex justify-between items-start gap-4 h-full">
                  <div className="flex-1 flex flex-col justify-between h-full">
                    <div>
                      <h5 className="text-sm font-bold text-on-surface dark:text-white mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                        {article.title}
                      </h5>
                      <p className="text-xs text-on-surface-variant dark:text-inverse-on-surface/70 line-clamp-2 leading-relaxed">
                        {article.description || article.content || 'Click to read full article...'}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-3 text-[10px] text-outline font-semibold">
                      {article.source_id && (
                        <span className="px-2 py-1 bg-surface-bright dark:bg-white/10 rounded-md border border-border/50 dark:border-white/10">
                          {article.source_id.toUpperCase()}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">schedule</span>
                        {new Date(article.pubDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                  </div>
                  {article.image_url && (
                    <div className="shrink-0 rounded-lg overflow-hidden border border-border/50 dark:border-white/10 w-20 h-20">
                      <img 
                        src={article.image_url} 
                        alt="Thumbnail" 
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    </div>
                  )}
                </div>
              </a>
            ))
          ) : (
            <div className="col-span-2 text-center py-8 bg-surface-container-low dark:bg-white/5 border border-dashed border-border dark:border-white/10 rounded-xl text-xs text-on-surface-variant dark:text-inverse-on-surface/50">
              No recent news found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
