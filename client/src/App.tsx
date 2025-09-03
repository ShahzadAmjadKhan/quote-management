import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { Button } from './components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Badge } from './components/ui/badge';
import { Plus, FileText, Settings, Users } from 'lucide-react';
import { QuotationBuilder } from './components/QuotationBuilder';
import { Dashboard } from './components/Dashboard';
import { TemplateManager } from './components/TemplateManager';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { ProductManager } from './components/ProductManager';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [user, setUser] = useState<{ id: string; name: string; email: string; role: 'sales' | 'admin' } | null>(null);

  // Sync active tab with URL hash for simple navigation and deep links
  useEffect(() => {
    const parseHash = () => {
      const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
      const [maybeTab, query] = hash.split('?');
      if (maybeTab === 'tab=create') {
        setActiveTab('create');
      } else if (maybeTab === 'tab=templates') {
        setActiveTab('templates');
      } else if (maybeTab === 'tab=products') {
        setActiveTab('products');
      } else if (maybeTab === 'tab=dashboard') {
        setActiveTab('dashboard');
      } else if (maybeTab === 'tab=login') {
        setActiveTab('login');
      }
    };
    parseHash();
    const onHash = () => parseHash();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const handleTabChange = (val: string) => {
    setActiveTab(val);
    // Only preserve existing query for non-create tabs.
    if (val === 'create') {
      window.location.hash = `tab=${val}`; // drop quoteId when manually switching to Create
    } else {
      const currentHash = window.location.hash;
      const query = currentHash.includes('?') ? currentHash.substring(currentHash.indexOf('?')) : '';
      window.location.hash = `tab=${val}${query}`;
    }
  };

  useEffect(() => {
    // Load existing session
    const stored = localStorage.getItem('session');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed?.user && parsed?.token) {
          setUser(parsed.user);
        }
      } catch {}
    }
  }, []);

  const logout = () => {
    localStorage.removeItem('session');
    setUser(null);
    window.location.hash = 'tab=login';
  };

  const userRole = user?.role ?? 'sales';

  const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const handleLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setLoading(true);
      try {
        const res = await fetch('http://localhost:4000/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || 'Login failed');
        }
        const data = await res.json();
        localStorage.setItem('session', JSON.stringify(data));
        setUser(data.user);
        window.location.hash = 'tab=dashboard';
      } catch (err: any) {
        setError(err?.message || 'Login failed');
      } finally {
        setLoading(false);
      }
    };
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-full max-w-2xl border rounded-lg p-4 bg-card">
          <h2 className="text-xl font-semibold mb-4">Log in to QuotePro</h2>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" />
            </div>
            {error && <div className="text-sm text-red-600">{error}</div>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </div>
      </div>
    );
  };

  if (!user) {
    if (activeTab !== 'login') {
      window.location.hash = 'tab=login';
    }
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-semibold">QuotePro</h1>
              <Badge variant={userRole === 'admin' ? 'default' : 'secondary'}>
                {userRole === 'admin' ? 'Admin' : 'Sales'}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-sm text-muted-foreground mr-2">{user.name}</div>
              <Button variant="outline" size="sm" onClick={logout}>Logout</Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="create">Create Quote</TabsTrigger>
            {userRole === 'admin' && (
              <TabsTrigger value="templates">Templates</TabsTrigger>
            )}
            {userRole === 'admin' && (
              <TabsTrigger value="products">Products</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="dashboard" className="mt-6">
            <Dashboard userRole={userRole} />
          </TabsContent>

          <TabsContent value="create" className="mt-6">
            <QuotationBuilder userRole={userRole} />
          </TabsContent>

          {userRole === 'admin' && (
            <TabsContent value="templates" className="mt-6">
              <TemplateManager userRole={userRole} />
            </TabsContent>
          )}

          {userRole === 'admin' && (
            <TabsContent value="products" className="mt-6">
              <ProductManager />
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  );
}