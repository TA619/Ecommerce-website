import React, { useState } from 'react';
import { LogOut, Menu, Moon, ShoppingBag, Sun, X } from 'lucide-react';
import { Button } from './ui/button';

export const AppShell = ({
  user,
  onLogout,
  navItems = [],
  activeTab,
  onTabChange,
  title,
  subtitle,
  primaryAction,
  cartCount,
  onOpenCart,
  theme = 'light',
  onToggleTheme,
  children,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const initials = (user?.name || 'NX')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const handleSelectNav = (id) => {
    onTabChange?.(id);
    setMobileNavOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between px-3 py-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            <span className="font-heading text-sm font-semibold tracking-tight text-foreground">
              NexusChain
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-md p-1 text-muted-foreground hover:text-foreground lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-0.5" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={item.testId}
                onClick={() => handleSelectNav(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                  isActive
                    ? 'bg-muted font-medium text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {Icon ? <Icon className="h-4 w-4 shrink-0 stroke-[1.75]" /> : null}
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' ? (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {item.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border pt-4 px-2 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{user?.name}</p>
            <p className="truncate text-xs capitalize text-muted-foreground">
              {user?.role} · {user?.city || 'Global'}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onLogout}
          data-testid="logout-button"
          className="w-full justify-start gap-2 px-2 text-muted-foreground hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <aside className="hidden lg:block w-56 shrink-0 border-r border-border bg-card/50 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-foreground/20 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-card border-r border-border h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 border-b border-border bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-heading text-sm font-semibold tracking-tight text-foreground">
                  {title}
                </h1>
                {subtitle ? (
                  <p className="hidden sm:block truncate text-xs text-muted-foreground">
                    {subtitle}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {primaryAction}

              {typeof cartCount === 'number' && onOpenCart ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onOpenCart}
                  data-testid="cart-button"
                  className="h-8 gap-1.5 rounded-full px-3 text-xs font-medium"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Bag</span>
                  <span className="tabular-nums text-muted-foreground">({cartCount})</span>
                </Button>
              ) : null}

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onToggleTheme}
                data-testid="theme-toggle"
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AppShell;
