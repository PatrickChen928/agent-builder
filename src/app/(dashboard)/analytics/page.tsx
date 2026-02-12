"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatCard } from "@/components/analytics/stat-card";
import {
  TokenUsageChart,
  CostByAgentChart,
  QualityTrendChart,
  SuccessRateChart,
} from "@/components/analytics/charts";
import {
  Zap,
  DollarSign,
  Clock,
  TrendingUp,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";

// Mock data - replace with real data from API
const mockTokenUsageData = [
  { date: "Feb 5", gpt4: 25000, claude: 15000, ollama: 5000 },
  { date: "Feb 6", gpt4: 32000, claude: 18000, ollama: 8000 },
  { date: "Feb 7", gpt4: 28000, claude: 22000, ollama: 6000 },
  { date: "Feb 8", gpt4: 45000, claude: 25000, ollama: 10000 },
  { date: "Feb 9", gpt4: 38000, claude: 20000, ollama: 12000 },
  { date: "Feb 10", gpt4: 42000, claude: 28000, ollama: 9000 },
  { date: "Feb 11", gpt4: 50000, claude: 32000, ollama: 15000 },
];

const mockCostByAgentData = [
  { name: "Support Bot", cost: 6.2 },
  { name: "Research Agent", cost: 3.1 },
  { name: "Code Helper", cost: 2.0 },
  { name: "Other", cost: 1.1 },
];

const mockQualityTrendData = [
  { date: "Feb 5", score: 7.2 },
  { date: "Feb 6", score: 7.5 },
  { date: "Feb 7", score: 7.8 },
  { date: "Feb 8", score: 7.4 },
  { date: "Feb 9", score: 8.1 },
  { date: "Feb 10", score: 8.3 },
  { date: "Feb 11", score: 8.5 },
];

const mockTopConsumers = [
  { name: "Support Bot", executions: 523, tokens: 412500, cost: 6.2, avgTokens: 789 },
  { name: "Research Agent", executions: 198, tokens: 256800, cost: 3.1, avgTokens: 1297 },
  { name: "Code Helper", executions: 312, tokens: 142100, cost: 2.0, avgTokens: 455 },
];

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState("7d");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-heading tracking-tight">Analytics</h1>
          <p className="text-muted-foreground mt-1">
            Track your usage, costs, and performance metrics
          </p>
        </div>
        <Tabs value={timeRange} onValueChange={setTimeRange}>
          <TabsList>
            <TabsTrigger value="today">Today</TabsTrigger>
            <TabsTrigger value="7d">7 Days</TabsTrigger>
            <TabsTrigger value="30d">30 Days</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Executions"
          value="1,234"
          trend={12}
          trendLabel="vs last period"
          icon={<Zap className="h-4 w-4" />}
        />
        <StatCard
          title="Tokens Used"
          value="856.2K"
          trend={8}
          trendLabel="vs last period"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatCard
          title="Total Cost"
          value="$12.45"
          trend={-5}
          trendLabel="vs last period"
          icon={<DollarSign className="h-4 w-4" />}
        />
        <StatCard
          title="Avg Latency"
          value="1.8s"
          trend={-15}
          trendLabel="vs last period"
          icon={<Clock className="h-4 w-4" />}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-4 lg:grid-cols-3">
        <TokenUsageChart data={mockTokenUsageData} />
        <CostByAgentChart data={mockCostByAgentData} />
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <QualityTrendChart data={mockQualityTrendData} />
        <SuccessRateChart success={892} failed={42} />
        <Card>
          <CardHeader>
            <CardTitle>User Satisfaction</CardTitle>
            <CardDescription>Feedback from users</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ThumbsUp className="h-5 w-5 text-green-600" />
                  <span>Positive</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold">892</span>
                  <Badge variant="secondary">85%</Badge>
                </div>
              </div>
              <div className="w-full bg-muted rounded-full h-3">
                <div
                  className="bg-green-600 h-3 rounded-full"
                  style={{ width: "85%" }}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ThumbsDown className="h-5 w-5 text-red-600" />
                  <span>Negative</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold">158</span>
                  <Badge variant="secondary">15%</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Consumers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Top Token Consumers</CardTitle>
          <CardDescription>Agents with highest token usage</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Executions</TableHead>
                <TableHead className="text-right">Tokens</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead className="text-right">Avg Tokens</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockTopConsumers.map((consumer) => (
                <TableRow key={consumer.name}>
                  <TableCell className="font-medium">{consumer.name}</TableCell>
                  <TableCell className="text-right">{consumer.executions}</TableCell>
                  <TableCell className="text-right">
                    {(consumer.tokens / 1000).toFixed(1)}K
                  </TableCell>
                  <TableCell className="text-right">${consumer.cost.toFixed(2)}</TableCell>
                  <TableCell className="text-right">{consumer.avgTokens}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
