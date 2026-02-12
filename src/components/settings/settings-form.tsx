"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Key, User, Bell, Loader2, Check, AlertCircle } from "lucide-react";
import { getApiKeys, saveApiKey, type ApiKeySettings } from "@/lib/actions/settings";

export function SettingsForm() {
  const [settings, setSettings] = useState<ApiKeySettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [openaiKey, setOpenaiKey] = useState("");
  const [anthropicKey, setAnthropicKey] = useState("");
  const [ollamaUrl, setOllamaUrl] = useState("");

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    const result = await getApiKeys();
    if (result.data) {
      setSettings(result.data);
      setOllamaUrl(result.data.ollama_url || "http://localhost:11434");
    }
    setLoading(false);
  };

  const handleSave = async (provider: "openai" | "anthropic" | "ollama", value: string) => {
    if (!value.trim()) return;

    setSaving(provider);
    setError(null);
    setSuccess(null);

    const result = await saveApiKey(provider, value.trim());

    if (result.success) {
      setSuccess(provider);
      // Clear the input after saving
      if (provider === "openai") setOpenaiKey("");
      if (provider === "anthropic") setAnthropicKey("");
      // Reload settings to show masked value
      await loadSettings();
      setTimeout(() => setSuccess(null), 3000);
    } else {
      setError(result.error || "Failed to save");
    }

    setSaving(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <Tabs defaultValue="api-keys" className="space-y-4">
      <TabsList>
        <TabsTrigger value="api-keys">
          <Key className="mr-2 h-4 w-4" />
          API Keys
        </TabsTrigger>
        <TabsTrigger value="profile">
          <User className="mr-2 h-4 w-4" />
          Profile
        </TabsTrigger>
        <TabsTrigger value="notifications">
          <Bell className="mr-2 h-4 w-4" />
          Notifications
        </TabsTrigger>
      </TabsList>

      <TabsContent value="api-keys" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>LLM API Keys</CardTitle>
            <CardDescription>
              Configure your API keys for different LLM providers. Keys are stored securely in your profile.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {error && (
              <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="openai-key">OpenAI API Key</Label>
              {settings?.openai_key && (
                <p className="text-xs text-muted-foreground">
                  Current: <span className="font-mono">{settings.openai_key}</span>
                </p>
              )}
              <div className="flex gap-2">
                <Input
                  id="openai-key"
                  type="password"
                  placeholder="sk-..."
                  className="font-mono"
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                />
                <Button
                  variant="outline"
                  onClick={() => handleSave("openai", openaiKey)}
                  disabled={saving === "openai" || !openaiKey.trim()}
                >
                  {saving === "openai" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : success === "openai" ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    "Save"
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Get your API key from{" "}
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  OpenAI Dashboard
                </a>
              </p>
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="anthropic-key">Anthropic API Key</Label>
              {settings?.anthropic_key && (
                <p className="text-xs text-muted-foreground">
                  Current: <span className="font-mono">{settings.anthropic_key}</span>
                </p>
              )}
              <div className="flex gap-2">
                <Input
                  id="anthropic-key"
                  type="password"
                  placeholder="sk-ant-..."
                  className="font-mono"
                  value={anthropicKey}
                  onChange={(e) => setAnthropicKey(e.target.value)}
                />
                <Button
                  variant="outline"
                  onClick={() => handleSave("anthropic", anthropicKey)}
                  disabled={saving === "anthropic" || !anthropicKey.trim()}
                >
                  {saving === "anthropic" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : success === "anthropic" ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    "Save"
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Get your API key from{" "}
                <a
                  href="https://console.anthropic.com/settings/keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Anthropic Console
                </a>
              </p>
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="ollama-url">Ollama Base URL</Label>
              <div className="flex gap-2">
                <Input
                  id="ollama-url"
                  type="text"
                  placeholder="http://localhost:11434"
                  className="font-mono"
                  value={ollamaUrl}
                  onChange={(e) => setOllamaUrl(e.target.value)}
                />
                <Button
                  variant="outline"
                  onClick={() => handleSave("ollama", ollamaUrl)}
                  disabled={saving === "ollama"}
                >
                  {saving === "ollama" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : success === "ollama" ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    "Save"
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Default: http://localhost:11434. Change if running Ollama on a different host.
              </p>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="profile" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Profile Settings</CardTitle>
            <CardDescription>Manage your account information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="display-name">Display Name</Label>
              <Input id="display-name" placeholder="Your name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="your@email.com" disabled />
              <p className="text-xs text-muted-foreground">
                Email cannot be changed after registration
              </p>
            </div>
            <Button>Save Changes</Button>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="notifications" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Notification Preferences</CardTitle>
            <CardDescription>Configure how you receive notifications</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Notification settings coming soon...</p>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
