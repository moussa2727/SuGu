"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../src/components/ui/card";
import { Button } from "../../../src/components/ui/button";
import { Input } from "../../../src/components/ui/input";
import { Textarea } from "../../../src/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../src/components/ui/select";
import {
  MessageSquare,
  Send,
  Search,
  Filter,
  Forward,
  Trash2,
  Star,
  Archive,
  User,
  Mail,
  Check,
  CheckCheck,
} from "lucide-react";

interface Message {
  id: number;
  sender: string;
  email: string;
  subject: string;
  preview: string;
  content: string;
  timestamp: string;
  status: string;
  priority: string;
  category: string;
}

export default function MessagesPage() {
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [replyText, setReplyText] = useState("");

  const messages = [
    {
      id: 1,
      sender: "Alice Johnson",
      email: "alice@example.com",
      subject: "Question about pricing",
      preview:
        "I was wondering if you offer any discounts for annual subscriptions...",
      content:
        "Hi there,\n\nI was wondering if you offer any discounts for annual subscriptions. I'm interested in your premium plan but would like to know if there are any special offers available.\n\nThanks,\nAlice",
      timestamp: "2 hours ago",
      status: "unread",
      priority: "high",
      category: "support",
    },
    {
      id: 2,
      sender: "Bob Smith",
      email: "bob@example.com",
      subject: "Feature request",
      preview: "Would it be possible to add dark mode to the dashboard?",
      content:
        "Hello,\n\nWould it be possible to add dark mode to the dashboard? I work late at night and the bright interface hurts my eyes.\n\nKeep up the great work!\nBob",
      timestamp: "5 hours ago",
      status: "read",
      priority: "medium",
      category: "feature",
    },
    {
      id: 3,
      sender: "Carol White",
      email: "carol@example.com",
      subject: "Bug report",
      preview: "I found an issue with the export functionality...",
      content:
        "Hi team,\n\nI found an issue with the export functionality. When I try to export data as PDF, it crashes the browser. This happens on Chrome version 119.\n\nLet me know if you need more details.\n\nCarol",
      timestamp: "1 day ago",
      status: "replied",
      priority: "high",
      category: "bug",
    },
    {
      id: 4,
      sender: "David Brown",
      email: "david@example.com",
      subject: "Thank you!",
      preview: "Just wanted to say thank you for the amazing service...",
      content:
        "Hey,\n\nJust wanted to say thank you for the amazing service. Your platform has completely transformed how we manage our projects.\n\nBest regards,\nDavid",
      timestamp: "2 days ago",
      status: "archived",
      priority: "low",
      category: "feedback",
    },
  ];

  const filteredMessages = messages.filter((message) => {
    const matchesSearch =
      message.sender.toLowerCase().includes(searchTerm.toLowerCase()) ||
      message.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      message.preview.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter =
      filterStatus === "all" || message.status === filterStatus;

    return matchesSearch && matchesFilter;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "unread":
        return <Mail className="h-4 w-4 text-blue-500" />;
      case "read":
        return <Check className="h-4 w-4 text-gray-400" />;
      case "replied":
        return <CheckCheck className="h-4 w-4 text-green-500" />;
      case "archived":
        return <Archive className="h-4 w-4 text-gray-400" />;
      default:
        return <Mail className="h-4 w-4 text-gray-400" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-700";
      case "medium":
        return "bg-yellow-100 text-yellow-700";
      case "low":
        return "bg-green-100 text-green-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const handleReply = () => {
    // Handle reply logic
    console.log("Reply sent:", replyText);
    setReplyText("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
          <p className="text-gray-600">Manage your customer communications</p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <Button variant="outline">
            <Archive className="h-4 w-4 mr-2" />
            Archive All
          </Button>
          <Button>
            <MessageSquare className="h-4 w-4 mr-2" />
            Compose
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Messages List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Inbox</CardTitle>
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                {messages.filter((m) => m.status === "unread").length} new
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Search and Filter */}
            <div className="p-4 border-b space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search messages..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger>
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Messages</SelectItem>
                  <SelectItem value="unread">Unread</SelectItem>
                  <SelectItem value="read">Read</SelectItem>
                  <SelectItem value="replied">Replied</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Messages List */}
            <div className="max-h-96 overflow-y-auto">
              {filteredMessages.map((message) => (
                <div
                  key={message.id}
                  onClick={() => setSelectedMessage(message)}
                  className={`p-4 border-b cursor-pointer transition-colors ${
                    selectedMessage?.id === message.id
                      ? "bg-blue-50 border-blue-200"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <User className="h-4 w-4 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {message.sender}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {message.email}
                        </p>
                      </div>
                    </div>
                    {getStatusIcon(message.status)}
                  </div>
                  <div className="mb-2">
                    <p className="font-medium text-gray-900 text-sm">
                      {message.subject}
                    </p>
                    <p className="text-sm text-gray-600 truncate">
                      {message.preview}
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(message.priority)}`}
                      >
                        {message.priority}
                      </span>
                      <span className="text-xs text-gray-500">
                        {message.timestamp}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Message Detail */}
        <Card className="lg:col-span-2">
          {selectedMessage ? (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{selectedMessage.subject}</CardTitle>
                    <CardDescription>
                      From {selectedMessage.sender} ({selectedMessage.email})
                    </CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button variant="outline" size="sm">
                      <Star className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Archive className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Message Content */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <User className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {selectedMessage.sender}
                        </p>
                        <p className="text-sm text-gray-500">
                          {selectedMessage.timestamp}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(selectedMessage.priority)}`}
                    >
                      {selectedMessage.priority}
                    </span>
                  </div>
                  <div className="whitespace-pre-wrap text-gray-700">
                    {selectedMessage.content}
                  </div>
                </div>

                {/* Reply Section */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Reply</h4>
                  <Textarea
                    placeholder="Type your reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    showCharCount
                    maxLength={1000}
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm">
                        <Forward className="h-4 w-4 mr-2" />
                        Forward
                      </Button>
                    </div>
                    <Button onClick={handleReply}>
                      <Send className="h-4 w-4 mr-2" />
                      Send Reply
                    </Button>
                  </div>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex items-center justify-center h-96">
              <div className="text-center text-gray-500">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Select a message to view</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
