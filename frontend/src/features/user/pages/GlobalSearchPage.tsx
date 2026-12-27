import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Dumbbell,
  Apple,
  Users,
  Trophy,
  MessageSquare,
  ArrowRight,
  Flame,
  Clock,
  ChevronRight,
  TrendingUp,
  X,
  AlertCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { userService } from '../../../services/userService';
import { ROUTE_PATHS } from '../../../app/router/routePaths';

interface SearchResult {
  _id: string;
  name?: string;
  title?: string;
  description?: string;
  resultType: 'exercise' | 'food' | 'user' | 'trainer' | 'challenge' | 'community';
  metadata?: Record<string, unknown>;
  calories?: number;
  protein?: number;
  muscleGroup?: string;
  difficulty?: string;
  category?: string;
  rating?: number;
}

const fetchRecentSearchTerms = () =>
  userService.getRecentSearches(5).then((terms) => Array.from(new Set(terms)).slice(0, 5));

const fetchPopularSearchTerms = () =>
  userService.getPopularSearches(5).then((popular) =>
    Array.from(new Map(popular.map((entry) => [entry.query.toLowerCase(), entry])).values()).slice(0, 5)
  );

export const GlobalSearchPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [popularSearches, setPopularSearches] = useState<Array<{ query: string; count: number }>>([]);
  const [popularLoading, setPopularLoading] = useState(true);

  const categories = [
    { id: 'all', label: 'All Results', icon: Search },
    { id: 'exercises', label: 'Exercises', icon: Dumbbell },
    { id: 'food', label: 'Food & Nutrition', icon: Apple },
    { id: 'trainers', label: 'Trainers', icon: Users },
    { id: 'challenges', label: 'Challenges', icon: Trophy },
    { id: 'community', label: 'Community Posts', icon: MessageSquare },
  ];

  const loadSearchHistory = useCallback(async () => {
    try {
      setRecentSearches(await fetchRecentSearchTerms());
    } catch {
      setRecentSearches([]);
    } finally {
      setRecentLoading(false);
    }
    try {
      setPopularSearches(await fetchPopularSearchTerms());
    } catch {
      setPopularSearches([]);
    } finally {
      setPopularLoading(false);
    }
  }, []);

  const performSearch = useCallback(
    async (query: string, type: string, persist: boolean) => {
      setLoading(true);
      setHasSearched(true);
      setSearchError('');
      try {
        const res = await userService.globalSearch(query, type);
        setResults(res || []);
        if (persist) {
          await userService.saveSearch(query, type);
          await loadSearchHistory();
        }
      } catch (err: unknown) {
        const message =
          typeof err === 'object' && err !== null && 'response' in err
            ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
            : undefined;
        setResults([]);
        setSearchError(message || 'Search is unavailable right now. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [loadSearchHistory]
  );

  useEffect(() => {
    let active = true;
    fetchRecentSearchTerms()
      .then((terms) => {
        if (active) setRecentSearches(terms);
      })
      .catch(() => {
        if (active) setRecentSearches([]);
      })
      .finally(() => {
        if (active) setRecentLoading(false);
      });
    fetchPopularSearchTerms()
      .then((popular) => {
        if (active) setPopularSearches(popular);
      })
      .catch(() => {
        if (active) setPopularSearches([]);
      })
      .finally(() => {
        if (active) setPopularLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    // Search as the user types, but only persist an explicit search below.
    const delay = setTimeout(() => {
      if (searchTerm.trim().length > 1) {
        void performSearch(searchTerm, activeCategory, false);
      } else {
        setResults([]);
        setHasSearched(false);
        setSearchError('');
      }
    }, 300);
    return () => clearTimeout(delay);
  }, [searchTerm, activeCategory, performSearch]);

  const handleSelectRecent = (term: string) => {
    setSearchTerm(term);
    void performSearch(term, activeCategory, true);
  };

  const handleSelectPopular = (term: string) => {
    setSearchTerm(term);
    void performSearch(term, activeCategory, true);
  };

  const getResultLink = (item: SearchResult) => {
    switch (item.resultType) {
      case 'exercise':
        return ROUTE_PATHS.USER.EXERCISES;
      case 'food':
        return ROUTE_PATHS.USER.FOOD_DATABASE;
      case 'trainer':
        return ROUTE_PATHS.USER.TRAINER_BOOKING;
      case 'challenge':
        return ROUTE_PATHS.USER.CHALLENGES;
      case 'community':
        return ROUTE_PATHS.USER.COMMUNITY;
      case 'user':
        return ROUTE_PATHS.USER.COMMUNITY;
      default:
        return ROUTE_PATHS.USER.DASHBOARD;
    }
  };

  const getResultBadge = (type: string) => {
    switch (type) {
      case 'exercise':
        return { label: 'Exercise', bg: 'bg-[#EBF7F1] text-[#159B65]', icon: Dumbbell };
      case 'food':
        return { label: 'Nutrition', bg: 'bg-[#EBF7F1] text-[#159B65]', icon: Apple };
      case 'trainer':
        return { label: 'Certified Trainer', bg: 'bg-[#EBF7F1] text-[#159B65]', icon: Users };
      case 'challenge':
        return { label: 'Challenge', bg: 'bg-[#EBF7F1] text-[#159B65]', icon: Trophy };
      case 'community':
        return { label: 'Community Post', bg: 'bg-[#EBF7F1] text-[#159B65]', icon: MessageSquare };
      case 'user':
      default:
        return { label: 'Member', bg: 'bg-[#F4F8F6] text-[#26332D]', icon: Users };
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#26332D] rounded-3xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#159B65]/20 text-[#159B65] text-xs font-semibold backdrop-blur-sm mb-3">
            <Search className="w-3.5 h-3.5" />
            Universal Platform Discovery
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Global Search</h1>
          <p className="text-[#DDE7E2] text-sm mt-1">
            Instantly query master exercises, food nutritional breakdown, certified personal trainers, global fitness challenges, and community discussions.
          </p>

          {/* Search Input Box */}
          <div className="mt-6 relative">
            <Search className="w-5 h-5 text-[#159B65] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchTerm.trim().length > 1) {
                  void performSearch(searchTerm.trim(), activeCategory, true);
                }
              }}
              placeholder="Search by exercise name, food item, trainer specialty, or challenge..."
              className="w-full pl-12 pr-12 py-4 bg-white text-[#26332D] rounded-2xl text-sm font-medium shadow-lg focus:outline-none focus:ring-4 focus:ring-[#DDE7E2]/40 transition"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#26332D] hover:text-[#26332D] font-bold text-xs bg-[#F4F8F6] hover:bg-[#F4F8F6] w-6 h-6 rounded-full flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const active = activeCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#159B65] text-white shadow-sm'
                  : 'bg-white text-[#26332D] hover:bg-[#F4F8F6] border border-[#DDE7E2]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Persisted personal history and aggregated popular terms */}
      {!hasSearched && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-[#26332D] uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#159B65]" />
              Recent Searches
            </h3>
            {recentLoading ? (
              <p className="text-xs text-[#4A5B53]">Loading your search history...</p>
            ) : recentSearches.length === 0 ? (
              <p className="text-xs text-[#4A5B53]">
                No saved searches yet. Enter a query and press Enter to start your history.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    onClick={() => handleSelectRecent(term)}
                    className="px-4 py-2 bg-[#F4F8F6] hover:bg-[#EBF7F1] text-[#26332D] hover:text-[#159B65] border border-[#DDE7E2]/80 rounded-xl text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Search className="w-3 h-3 text-[#159B65]" />
                    {term}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-[#26332D] uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#159B65]" />
              Popular Right Now
            </h3>
            {popularLoading ? (
              <p className="text-xs text-[#4A5B53]">Aggregating popular searches...</p>
            ) : popularSearches.length === 0 ? (
              <p className="text-xs text-[#4A5B53]">
                No popular searches have been recorded yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {popularSearches.map((entry) => (
                  <button
                    key={entry.query}
                    onClick={() => handleSelectPopular(entry.query)}
                    className="px-4 py-2 bg-[#EBF7F1] hover:bg-[#DDE7E2] text-[#26332D] border border-[#159B65]/20 rounded-xl text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Flame className="w-3 h-3 text-[#159B65]" />
                    {entry.query}
                    <span className="text-[10px] font-bold text-[#159B65]">×{entry.count}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {searchError && (
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] text-sm text-[#26332D] flex items-center gap-2">
          <AlertCircle className="w-4 h-4" /> {searchError}
        </div>
      )}

      {/* Results View */}
      {loading ? (
        <div className="bg-white rounded-3xl p-16 text-center border border-[#DDE7E2]">
          <div className="w-8 h-8 border-4 border-[#DDE7E2] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-[#26332D] text-sm">Searching the global registry...</p>
        </div>
      ) : hasSearched && results.length === 0 ? (
        <div className="bg-white rounded-3xl p-16 text-center border border-[#DDE7E2]">
          <Search className="w-12 h-12 text-[#26332D] mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#26332D]">No results found for "{searchTerm}"</h3>
          <p className="text-xs text-[#26332D] mt-1">Try broadening your search term or selecting "All Results" tab.</p>
        </div>
      ) : (
        hasSearched && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#26332D] font-medium px-2">
              <span>Found {results.length} results</span>
              <span>Sorted by platform relevance</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.map((item, idx) => {
                const badge = getResultBadge(item.resultType);
                const Icon = badge.icon;
                const link = getResultLink(item);

                return (
                  <Link
                    key={item._id || idx}
                    to={link}
                    className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm hover:border-[#DDE7E2] hover:shadow-md transition flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badge.bg}`}>
                          <Icon className="w-3 h-3" />
                          {badge.label}
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#26332D] group-hover:text-[#159B65] group-hover:translate-x-1 transition" />
                      </div>

                      <h4 className="text-base font-bold text-[#26332D] group-hover:text-[#159B65] transition">
                        {item.name || item.title || 'Platform Item'}
                      </h4>
                      <p className="text-xs text-[#26332D] mt-1 line-clamp-2 leading-relaxed">
                        {item.description || 'View detailed information and manage logs on the dedicated module page.'}
                      </p>
                    </div>

                    {/* Metadata tags */}
                    <div className="mt-4 pt-3 border-t border-[#DDE7E2] flex items-center justify-between text-[11px] text-[#26332D]">
                      <span>Click to open in module</span>
                      <span className="font-bold text-[#159B65] flex items-center gap-1">
                        Explore <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )
      )}
    </div>
  );
};

export default GlobalSearchPage;