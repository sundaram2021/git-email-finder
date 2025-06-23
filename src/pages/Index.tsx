import { useState } from "react";
import { Search, Github, Mail, User, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface GitHubUser {
  login: string;
  name: string;
  avatar_url: string;
  email: string;
  bio: string;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
  html_url: string;
}

const Index = () => {
  const [username, setUsername] = useState("");
  const [userData, setUserData] = useState<GitHubUser | null>(null);
  const [foundEmail, setFoundEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchCommitEmails = async (username: string): Promise<string | null> => {
    try {
      // Get user's repositories
      const reposResponse = await fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=10`);
      if (!reposResponse.ok) return null;
      
      const repos = await reposResponse.json();
      
      // Try to get commits from the most recent repositories
      for (const repo of repos.slice(0, 5)) {
        try {
          const commitsResponse = await fetch(`https://api.github.com/repos/${username}/${repo.name}/commits?author=${username}&per_page=10`);
          if (!commitsResponse.ok) continue;
          
          const commits = await commitsResponse.json();
          
          // Look for commits with email addresses
          for (const commit of commits) {
            if (commit.commit?.author?.email && 
                commit.commit.author.email !== 'noreply@github.com' &&
                !commit.commit.author.email.includes('users.noreply.github.com')) {
              return commit.commit.author.email;
            }
          }
        } catch (err) {
          continue; // Skip this repo and try the next one
        }
      }
      
      return null;
    } catch (err) {
      console.log('Error fetching commit emails:', err);
      return null;
    }
  };

  const searchUser = async () => {
    if (!username.trim()) {
      setError("Please enter a GitHub username");
      return;
    }

    setLoading(true);
    setError("");
    setUserData(null);
    setFoundEmail(null);

    try {
      const response = await fetch(`https://api.github.com/users/${username.trim()}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("User not found");
        }
        throw new Error("Failed to fetch user data");
      }

      const data = await response.json();
      setUserData(data);
      
      // If no public email, try to find it from commits
      if (!data.email) {
        console.log("No public email found, searching commit history...");
        const commitEmail = await fetchCommitEmails(username.trim());
        if (commitEmail) {
          setFoundEmail(commitEmail);
        } else {
          setError("No email address found in profile or commit history");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    searchUser();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(56,189,248,0.1),transparent)] pointer-events-none" />
      
      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="p-3 bg-blue-500/20 rounded-2xl backdrop-blur-sm border border-blue-500/30">
              <Github className="w-8 h-8 text-blue-400" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
              Git Email Finder
            </h1>
          </div>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed">
            Discover the email address associated with any GitHub username. 
            We search both public profiles and commit history to find email addresses.
          </p>
        </div>

        {/* Search Form */}
        <Card className="max-w-2xl mx-auto mb-8 bg-slate-800/50 border-slate-700 backdrop-blur-sm">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Enter GitHub username (e.g., octocat)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pl-10 h-12 bg-slate-700/50 border-slate-600 text-white placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500/20"
                />
              </div>
              <Button 
                type="submit" 
                disabled={loading}
                className="w-full h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium transition-all duration-200 disabled:opacity-50"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Searching...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Search className="w-4 h-4" />
                    Find Email
                  </div>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Error Message */}
        {error && (
          <Card className="max-w-2xl mx-auto mb-8 bg-red-500/10 border-red-500/30 backdrop-blur-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-red-400">
                <AlertCircle className="w-5 h-5" />
                <span>{error}</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* User Results */}
        {userData && (
          <Card className="max-w-4xl mx-auto bg-slate-800/50 border-slate-700 backdrop-blur-sm animate-in fade-in-50 slide-in-from-bottom-4 duration-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-white">
                <Github className="w-6 h-6 text-blue-400" />
                GitHub Profile Found
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid md:grid-cols-3 gap-6">
                {/* Profile Section */}
                <div className="md:col-span-1 text-center">
                  <Avatar className="w-32 h-32 mx-auto mb-4 ring-4 ring-blue-500/30">
                    <AvatarImage src={userData.avatar_url} alt={userData.name || userData.login} />
                    <AvatarFallback className="bg-slate-700 text-white text-2xl">
                      {(userData.name || userData.login).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="text-xl font-bold text-white mb-1">
                    {userData.name || userData.login}
                  </h3>
                  <p className="text-slate-400 mb-3">@{userData.login}</p>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="border-slate-600 text-slate-300 hover:bg-slate-700"
                    onClick={() => window.open(userData.html_url, '_blank')}
                  >
                    View Profile
                  </Button>
                </div>

                {/* Info Section */}
                <div className="md:col-span-2 space-y-4">
                  {/* Email */}
                  <div className="p-4 bg-slate-700/50 rounded-lg border border-slate-600">
                    <div className="flex items-center gap-2 mb-2">
                      <Mail className="w-5 h-5 text-green-400" />
                      <span className="font-medium text-white">Email Address</span>
                    </div>
                    {userData.email || foundEmail ? (
                      <div className="flex items-center gap-2">
                        <span className="text-green-400 font-mono text-lg">{userData.email || foundEmail}</span>
                        <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30">
                          {userData.email ? 'Public' : 'From Commits'}
                        </Badge>
                      </div>
                    ) : (
                      <span className="text-slate-400">Not found in profile or commit history</span>
                    )}
                  </div>

                  {/* Bio */}
                  {userData.bio && (
                    <div className="p-4 bg-slate-700/50 rounded-lg border border-slate-600">
                      <h4 className="font-medium text-white mb-2">Bio</h4>
                      <p className="text-slate-300">{userData.bio}</p>
                    </div>
                  )}

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-3 bg-slate-700/50 rounded-lg border border-slate-600">
                      <div className="text-2xl font-bold text-blue-400">{userData.public_repos}</div>
                      <div className="text-sm text-slate-400">Repositories</div>
                    </div>
                    <div className="text-center p-3 bg-slate-700/50 rounded-lg border border-slate-600">
                      <div className="text-2xl font-bold text-purple-400">{userData.followers}</div>
                      <div className="text-sm text-slate-400">Followers</div>
                    </div>
                    <div className="text-center p-3 bg-slate-700/50 rounded-lg border border-slate-600">
                      <div className="text-2xl font-bold text-green-400">{userData.following}</div>
                      <div className="text-sm text-slate-400">Following</div>
                    </div>
                  </div>

                  {/* Join Date */}
                  <div className="p-3 bg-slate-700/50 rounded-lg border border-slate-600">
                    <span className="text-slate-400">Member since: </span>
                    <span className="text-white">
                      {new Date(userData.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center mt-16 text-slate-500">
            <p><small>&copy; 2025 <a href="https://github.com/sundaram2021" target="_blank" rel="noopener">sundaram2021</a>. All rights reserved.</small></p>
        </div>
      </div>
    </div>
  );
};

export default Index;
