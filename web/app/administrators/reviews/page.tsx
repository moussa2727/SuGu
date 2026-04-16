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
  Star,
  Search,
  Filter,
  Reply,
  Trash2,
  Flag,
  ThumbsUp,
  ThumbsDown,
  User,
  TrendingUp,
  MessageSquare,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";

interface Review {
  id: number;
  customer: string;
  email: string;
  product: string;
  rating: number;
  title: string;
  content: string;
  timestamp: string;
  status: string;
  helpful: number;
  notHelpful: number;
  verified: boolean;
  category: string;
}

export default function ReviewsPage() {
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRating, setFilterRating] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [replyText, setReplyText] = useState("");

  const reviews = [
    {
      id: 1,
      customer: "Emily Chen",
      email: "emily@example.com",
      product: "Premium Plan",
      rating: 5,
      title: "Excellent Service!",
      content:
        "I've been using this service for 6 months now and it's been fantastic. The customer support is responsive and the features are exactly what I needed.",
      timestamp: "2 days ago",
      status: "published",
      helpful: 23,
      notHelpful: 2,
      verified: true,
      category: "service",
    },
    {
      id: 2,
      customer: "Michael Rodriguez",
      email: "michael@example.com",
      product: "Basic Plan",
      rating: 3,
      title: "Good but could be better",
      content:
        "The platform is solid overall, but I feel the basic plan is a bit limited for the price. Would love to see more features included.",
      timestamp: "1 week ago",
      status: "pending",
      helpful: 8,
      notHelpful: 5,
      verified: true,
      category: "pricing",
    },
    {
      id: 3,
      customer: "Sarah Johnson",
      email: "sarah@example.com",
      product: "Enterprise Plan",
      rating: 4,
      title: "Great for teams",
      content:
        "The enterprise plan has been perfect for our team. The collaboration features are top-notch. Only issue is the mobile app could use some improvements.",
      timestamp: "2 weeks ago",
      status: "published",
      helpful: 15,
      notHelpful: 3,
      verified: true,
      category: "features",
    },
    {
      id: 4,
      customer: "James Wilson",
      email: "james@example.com",
      product: "Basic Plan",
      rating: 2,
      title: "Not satisfied",
      content:
        "Had some issues with billing and the support team took too long to respond. The features are okay but the customer service needs improvement.",
      timestamp: "3 weeks ago",
      status: "flagged",
      helpful: 3,
      notHelpful: 12,
      verified: false,
      category: "support",
    },
    {
      id: 5,
      customer: "Lisa Anderson",
      email: "lisa@example.com",
      product: "Premium Plan",
      rating: 5,
      title: "Worth every penny!",
      content:
        "Absolutely love this platform! It has streamlined our workflow and saved us countless hours. Highly recommend!",
      timestamp: "1 month ago",
      status: "published",
      helpful: 34,
      notHelpful: 1,
      verified: true,
      category: "general",
    },
  ];

  const filteredReviews = reviews.filter((review) => {
    const matchesSearch =
      review.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.content.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRating =
      filterRating === "all" || review.rating === parseInt(filterRating);
    const matchesStatus =
      filterStatus === "all" || review.status === filterStatus;

    return matchesSearch && matchesRating && matchesStatus;
  });

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating ? "text-yellow-400 fill-current" : "text-gray-300"
        }`}
      />
    ));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "published":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case "flagged":
        return <Flag className="h-4 w-4 text-red-500" />;
      case "rejected":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "published":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "flagged":
        return "bg-red-100 text-red-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getRatingStats = () => {
    const totalReviews = reviews.length;
    const averageRating = (
      reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
    ).toFixed(1);

    return { totalReviews, averageRating };
  };

  const handleReply = () => {
    // Handle reply logic
    console.log("Reply sent:", replyText);
    setReplyText("");
  };

  const { totalReviews, averageRating } = getRatingStats();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reviews</h1>
          <p className="text-gray-600">Manage customer reviews and feedback</p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <Button variant="outline">
            <TrendingUp className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button>
            <MessageSquare className="h-4 w-4 mr-2" />
            Request Reviews
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Reviews
            </CardTitle>
            <MessageSquare className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {totalReviews}
            </div>
            <p className="text-sm text-gray-600">All time</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Average Rating
            </CardTitle>
            <Star className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {averageRating}
            </div>
            <div className="flex items-center">
              {renderStars(Math.round(parseFloat(averageRating)))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Pending
            </CardTitle>
            <Clock className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {reviews.filter((r) => r.status === "pending").length}
            </div>
            <p className="text-sm text-gray-600">Need review</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Reviews List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>All Reviews</CardTitle>
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                {reviews.filter((r) => r.status === "pending").length} pending
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Search and Filter */}
            <div className="p-4 border-b space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search reviews..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select value={filterRating} onValueChange={setFilterRating}>
                  <SelectTrigger>
                    <Star className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Rating" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Ratings</SelectItem>
                    <SelectItem value="5">5 Stars</SelectItem>
                    <SelectItem value="4">4 Stars</SelectItem>
                    <SelectItem value="3">3 Stars</SelectItem>
                    <SelectItem value="2">2 Stars</SelectItem>
                    <SelectItem value="1">1 Star</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger>
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="flagged">Flagged</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Reviews List */}
            <div className="max-h-96 overflow-y-auto">
              {filteredReviews.map((review) => (
                <div
                  key={review.id}
                  onClick={() => setSelectedReview(review)}
                  className={`p-4 border-b cursor-pointer transition-colors ${
                    selectedReview?.id === review.id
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
                          {review.customer}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {review.product}
                        </p>
                      </div>
                    </div>
                    {getStatusIcon(review.status)}
                  </div>
                  <div className="mb-2">
                    <div className="flex items-center mb-1">
                      {renderStars(review.rating)}
                      <span className="ml-2 text-sm text-gray-500">
                        ({review.rating}.0)
                      </span>
                    </div>
                    <p className="font-medium text-gray-900 text-sm">
                      {review.title}
                    </p>
                    <p className="text-sm text-gray-600 truncate">
                      {review.content}
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {review.verified && (
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                          Verified
                        </span>
                      )}
                      <span className="text-xs text-gray-500">
                        {review.timestamp}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Review Detail */}
        <Card className="lg:col-span-2">
          {selectedReview ? (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{selectedReview.title}</CardTitle>
                    <CardDescription>
                      Review by {selectedReview.customer} for{" "}
                      {selectedReview.product}
                    </CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button variant="outline" size="sm">
                      <ThumbsUp className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Flag className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Review Content */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <User className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {selectedReview.customer}
                        </p>
                        <p className="text-sm text-gray-500">
                          {selectedReview.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {renderStars(selectedReview.rating)}
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedReview.status)}`}
                      >
                        {selectedReview.status}
                      </span>
                    </div>
                  </div>
                  <div className="mb-4">
                    <p className="text-gray-700 whitespace-pre-wrap">
                      {selectedReview.content}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <div className="flex items-center space-x-4">
                      <span className="flex items-center">
                        <ThumbsUp className="h-4 w-4 mr-1" />
                        {selectedReview.helpful}
                      </span>
                      <span className="flex items-center">
                        <ThumbsDown className="h-4 w-4 mr-1" />
                        {selectedReview.notHelpful}
                      </span>
                    </div>
                    <span>{selectedReview.timestamp}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-3">
                  <Button variant="outline">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Approve
                  </Button>
                  <Button variant="outline">
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                  <Button variant="outline">
                    <Flag className="h-4 w-4 mr-2" />
                    Flag
                  </Button>
                </div>

                {/* Reply Section */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Public Reply</h4>
                  <Textarea
                    placeholder="Write a public reply to this review..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    showCharCount
                    maxLength={500}
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm">
                        Save as Draft
                      </Button>
                    </div>
                    <Button onClick={handleReply}>
                      <Reply className="h-4 w-4 mr-2" />
                      Publish Reply
                    </Button>
                  </div>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex items-center justify-center h-96">
              <div className="text-center text-gray-500">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Select a review to view details</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
