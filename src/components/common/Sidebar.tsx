import React, { useState } from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import {
  Bookmark as BookmarkIcon,
  Star,
  Pin,
  Clock,
  Folder,
  Tag,
  Upload,
  Download,
  Sparkles,
  BarChart3,
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight,
  Plus,
  BookmarkCheck,
  Shield,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onCloseMobile: () => void;
  onOpenImport: () => void;
  onOpenExport: () => void;
  onOpenCategoryManager: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onCloseMobile,
  onOpenImport,
  onOpenExport,
  onOpenCategoryManager,
}) => {
  const {
    user,
    isGuest,
    logout,
    bookmarks,
    activeNavView,
    setActiveNavView,
    selectedCategory,
    setSelectedCategory,
    selectedTag,
    setSelectedTag,
    categories,
    allTags,
  } = useBookmarks();

  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const [tagsOpen, setTagsOpen] = useState(true);

  const totalCount = bookmarks.length;
  const favoritesCount = bookmarks.filter((b) => b.favorite).length;
  const pinnedCount = bookmarks.filter((b) => b.pinned).length;

  const handleNavClick = (view: typeof activeNavView) => {
    setActiveNavView(view);
    setSelectedCategory(null);
    setSelectedTag(null);
    onCloseMobile();
  };

  const handleCategoryClick = (categoryName: string) => {
    setActiveNavView('all');
    setSelectedCategory(selectedCategory === categoryName ? null : categoryName);
    setSelectedTag(null);
    onCloseMobile();
  };

  const handleTagClick = (tagName: string) => {
    setActiveNavView('all');
    setSelectedTag(selectedTag === tagName ? null : tagName);
    onCloseMobile();
  };

  const getCategoryCount = (catName: string) => {
    return bookmarks.filter((b) => b.category.toLowerCase() === catName.toLowerCase()).length;
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs md:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 md:z-20 h-screen w-72 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <BookmarkCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-slate-900 dark:text-white uppercase leading-none">
                Bookmarks
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium tracking-wide">
                Save. Organize. Find.
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Navigation Sections */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 text-sm">
          {/* Main Views */}
          <div className="space-y-1">
            <button
              onClick={() => handleNavClick('all')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                activeNavView === 'all' && !selectedCategory && !selectedTag
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <BookmarkIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Bookmarks</span>
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {totalCount}
              </span>
            </button>

            <button
              onClick={() => handleNavClick('favorites')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                activeNavView === 'favorites'
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Star className="w-4 h-4 text-amber-500" />
                <span>Favorites</span>
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {favoritesCount}
              </span>
            </button>

            <button
              onClick={() => handleNavClick('pinned')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                activeNavView === 'pinned'
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Pin className="w-4 h-4 text-indigo-500" />
                <span>Pinned</span>
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {pinnedCount}
              </span>
            </button>

            <button
              onClick={() => handleNavClick('recent')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                activeNavView === 'recent'
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-emerald-500" />
                <span>Recent</span>
              </div>
            </button>
          </div>

          {/* ORGANIZE SECTION */}
          <div>
            <div className="flex items-center justify-between px-3 mb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Organize
              </span>
            </div>

            {/* Categories */}
            <div>
              <div className="flex items-center justify-between px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <button
                  onClick={() => setCategoriesOpen(!categoriesOpen)}
                  className="flex items-center gap-1.5 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  {categoriesOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  <Folder className="w-3.5 h-3.5" />
                  <span>Categories</span>
                </button>
                <button
                  onClick={onOpenCategoryManager}
                  title="Manage Categories"
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-blue-600 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {categoriesOpen && (
                <div className="pl-4 pr-1 space-y-0.5 max-h-48 overflow-y-auto">
                  {categories.map((cat) => {
                    const count = getCategoryCount(cat);
                    const isSelected = selectedCategory?.toLowerCase() === cat.toLowerCase();
                    return (
                      <button
                        key={cat}
                        onClick={() => handleCategoryClick(cat)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-100/70 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{cat}</span>
                        {count > 0 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Tags */}
            <div className="mt-3">
              <div className="flex items-center justify-between px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <button
                  onClick={() => setTagsOpen(!tagsOpen)}
                  className="flex items-center gap-1.5 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  {tagsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  <Tag className="w-3.5 h-3.5" />
                  <span>Tags</span>
                </button>
              </div>

              {tagsOpen && (
                <div className="px-3 pt-1 flex flex-wrap gap-1 max-h-36 overflow-y-auto">
                  {allTags.length === 0 ? (
                    <span className="text-[11px] text-slate-400 italic">No tags yet</span>
                  ) : (
                    allTags.map(({ tag, count }) => {
                      const isSelected = selectedTag?.toLowerCase() === tag.toLowerCase();
                      return (
                        <button
                          key={tag}
                          onClick={() => handleTagClick(tag)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <span>#{tag}</span>
                          <span className="text-[10px] opacity-75">({count})</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          {/* TOOLS SECTION */}
          <div>
            <div className="px-3 mb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Tools
              </span>
            </div>
            <div className="space-y-1">
              <button
                onClick={() => {
                  onOpenImport();
                  onCloseMobile();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-sky-500" />
                <span>Import Bookmarks</span>
              </button>

              <button
                onClick={() => {
                  onOpenExport();
                  onCloseMobile();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-indigo-500" />
                <span>Export Bookmarks</span>
              </button>

              <button
                onClick={() => handleNavClick('cleanup')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                  activeNavView === 'cleanup'
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <Sparkles className="w-4 h-4 text-purple-500" />
                <span>Cleanup</span>
              </button>

              <button
                onClick={() => handleNavClick('statistics')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                  activeNavView === 'statistics'
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <BarChart3 className="w-4 h-4 text-amber-500" />
                <span>Statistics</span>
              </button>
            </div>
          </div>

          {/* SYSTEM SECTION */}
          <div>
            <div className="px-3 mb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                System
              </span>
            </div>
            <button
              onClick={() => handleNavClick('settings')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                activeNavView === 'settings'
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Settings className="w-4 h-4 text-slate-500" />
              <span>Settings</span>
            </button>

            <button
              onClick={() => handleNavClick('legal')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                activeNavView === 'legal'
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Shield className="w-4 h-4 text-slate-500" />
              <span>Legal & Policies</span>
            </button>
          </div>
        </div>

        {/* User Profile & Account Footer */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          {user && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={user.picture}
                  alt={user.name}
                  className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-600"
                  onError={(e) => {
                    // Fallback avatar
                    (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      user.name
                    )}&background=2563eb&color=fff`;
                  }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1.5">
                    <span>{user.name}</span>
                    {isGuest && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                        Guest
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {isGuest ? 'Device storage only' : user.email}
                  </div>
                </div>
              </div>

              <button
                onClick={logout}
                title="Log out"
                aria-label="Log out"
                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-md transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
