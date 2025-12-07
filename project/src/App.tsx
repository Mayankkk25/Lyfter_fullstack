import { useState } from 'react';
import { ScraperForm } from './components/ScraperForm';
import { ResultsDisplay } from './components/ResultsDisplay';
import { Globe, AlertCircle } from 'lucide-react';

function App() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleScrape = async (url: string) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('http://localhost:8000/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        throw new Error(`Failed to scrape: ${response.statusText}`);
      }

      const data = await response.json();
      setResult(data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while scraping');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-3 mb-2">
            <Globe className="w-10 h-10 text-blue-600" />
            <h1 className="text-4xl font-bold text-gray-900">Universal Web Scraper</h1>
          </div>
          <p className="text-gray-600 mb-8 text-center max-w-2xl">
            Extract structured data from any website. Handles both static and JavaScript-rendered
            content with intelligent section detection.
          </p>

          <ScraperForm onSubmit={handleScrape} loading={loading} />

          {error && (
            <div className="mt-6 w-full max-w-3xl bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-red-900">Error</p>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          )}

          {result && (
            <div className="mt-8 w-full flex justify-center">
              <ResultsDisplay result={result} />
            </div>
          )}

          {!result && !loading && !error && (
            <div className="mt-12 max-w-2xl text-center">
              <p className="text-gray-500 mb-4">Try scraping these example URLs:</p>
              <div className="space-y-2 text-sm">
                <p className="text-gray-600">
                  <span className="font-medium">Static:</span>{' '}
                  https://en.wikipedia.org/wiki/Artificial_intelligence
                </p>
                <p className="text-gray-600">
                  <span className="font-medium">JS-rendered:</span> https://vercel.com/
                </p>
                <p className="text-gray-600">
                  <span className="font-medium">Pagination:</span> https://news.ycombinator.com/
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
