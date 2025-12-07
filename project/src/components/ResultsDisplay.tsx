import { useState } from 'react';
import { ChevronDown, ChevronRight, Download, AlertCircle } from 'lucide-react';

interface Section {
  id: string;
  type: string;
  label: string;
  sourceUrl: string;
  content: {
    headings: string[];
    text: string;
    links: Array<{ text: string; href: string }>;
    images: Array<{ src: string; alt: string }>;
    lists: string[][];
    tables: any[];
  };
  rawHtml: string;
  truncated: boolean;
}

interface ScrapeResult {
  url: string;
  scrapedAt: string;
  meta: {
    title: string;
    description: string;
    language: string;
    canonical: string | null;
    strategy?: string;
  };
  sections: Section[];
  interactions: {
    clicks: string[];
    scrolls: number;
    pages: string[];
  };
  errors: Array<{ message: string; phase: string }>;
}

interface ResultsDisplayProps {
  result: ScrapeResult;
}

export function ResultsDisplay({ result }: ResultsDisplayProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const downloadJSON = () => {
    const dataStr = JSON.stringify(result, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scrape-${new Date().getTime()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-6xl bg-white rounded-lg shadow-lg overflow-hidden">
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold mb-2">{result.meta.title || 'Untitled Page'}</h2>
            <p className="text-blue-100 text-sm mb-1">{result.url}</p>
            <p className="text-blue-200 text-xs">
              Scraped at {new Date(result.scrapedAt).toLocaleString()}
              {result.meta.strategy && ` • Strategy: ${result.meta.strategy}`}
            </p>
          </div>
          <button
            onClick={downloadJSON}
            className="flex items-center gap-2 bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-blue-50 transition-colors font-medium"
          >
            <Download className="w-4 h-4" />
            Download JSON
          </button>
        </div>
      </div>

      {result.errors.length > 0 && (
        <div className="p-4 bg-yellow-50 border-b border-yellow-200">
          <div className="flex items-start gap-2 text-yellow-800">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Warnings:</p>
              {result.errors.map((error, idx) => (
                <p key={idx} className="text-sm">
                  [{error.phase}] {error.message}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="p-6">
        <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-gray-600 mb-1">Sections Found</p>
            <p className="text-2xl font-bold text-gray-900">{result.sections.length}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-gray-600 mb-1">Interactions</p>
            <p className="text-sm text-gray-900">
              {result.interactions.clicks.length} clicks, {result.interactions.scrolls} scrolls
            </p>
          </div>
        </div>

        <h3 className="text-lg font-semibold mb-4">Sections</h3>
        <div className="space-y-2">
          {result.sections.map((section) => {
            const isExpanded = expandedSections.has(section.id);
            return (
              <div key={section.id} className="border border-gray-200 rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleSection(section.id)}
                  className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    )}
                    <div className="text-left">
                      <p className="font-medium text-gray-900">{section.label}</p>
                      <p className="text-sm text-gray-500">
                        Type: {section.type} • ID: {section.id}
                      </p>
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-4 bg-gray-50 border-t border-gray-200">
                    <div className="space-y-4">
                      {section.content.headings.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">Headings:</p>
                          <ul className="list-disc list-inside text-sm text-gray-600">
                            {section.content.headings.map((heading, idx) => (
                              <li key={idx}>{heading}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {section.content.text && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">Text Content:</p>
                          <p className="text-sm text-gray-600 line-clamp-3">
                            {section.content.text.substring(0, 300)}
                            {section.content.text.length > 300 && '...'}
                          </p>
                        </div>
                      )}

                      {section.content.links.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">
                            Links ({section.content.links.length}):
                          </p>
                          <ul className="space-y-1 text-sm">
                            {section.content.links.slice(0, 5).map((link, idx) => (
                              <li key={idx}>
                                <a
                                  href={link.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline"
                                >
                                  {link.text || link.href}
                                </a>
                              </li>
                            ))}
                            {section.content.links.length > 5 && (
                              <li className="text-gray-500">
                                ... and {section.content.links.length - 5} more
                              </li>
                            )}
                          </ul>
                        </div>
                      )}

                      {section.content.images.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">
                            Images ({section.content.images.length}):
                          </p>
                          <div className="grid grid-cols-4 gap-2">
                            {section.content.images.slice(0, 4).map((image, idx) => (
                              <img
                                key={idx}
                                src={image.src}
                                alt={image.alt}
                                className="w-full h-20 object-cover rounded"
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      <details className="text-sm">
                        <summary className="cursor-pointer font-medium text-gray-700 hover:text-gray-900">
                          View Raw JSON
                        </summary>
                        <pre className="mt-2 p-3 bg-gray-900 text-gray-100 rounded overflow-x-auto text-xs">
                          {JSON.stringify(section, null, 2)}
                        </pre>
                      </details>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
