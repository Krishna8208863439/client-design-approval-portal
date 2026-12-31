"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, MessageCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    role: string;
  };
}

interface Props {
  designId: string;
  comments: Comment[];
  currentUserId: string;
}

const roleColors: Record<string, string> = {
  ADMIN: "bg-purple-100 text-purple-700",
  DESIGNER: "bg-blue-100 text-blue-700",
  CLIENT: "bg-green-100 text-green-700",
};

export function CommentSection({ designId, comments: initialComments, currentUserId }: Props) {
  const [comments, setComments] = useState(initialComments);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;

    setLoading(true);
    const res = await fetch(`/api/designs/${designId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });

    setLoading(false);

    if (res.ok) {
      const comment = await res.json();
      setComments((prev) => [...prev, {
        ...comment,
        createdAt: comment.createdAt,
      }]);
      setContent("");
      router.refresh();
    } else {
      const data = await res.json();
      toast(data.error ?? "Failed to post comment", "error");
    }
  }

  return (
    <Card>
      <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-gray-500" />
        <h2 className="font-semibold text-gray-900">Comments ({comments.length})</h2>
      </div>

      <div className="divide-y divide-gray-100">
        {comments.length === 0 ? (
          <div className="px-6 py-8 text-center text-gray-400 text-sm">
            No comments yet. Be the first to leave feedback.
          </div>
        ) : (
          comments.map((comment) => {
            const initials = (comment.author.name ?? comment.author.email).charAt(0).toUpperCase();
            const isOwn = comment.author.id === currentUserId;

            return (
              <div key={comment.id} className={`px-6 py-4 ${isOwn ? "bg-indigo-50/40" : ""}`}>
                <div className="flex items-start gap-3">
                  <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-indigo-700 text-sm font-medium">{initials}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm text-gray-900">
                        {comment.author.name ?? comment.author.email}
                      </span>
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${roleColors[comment.author.role] ?? "bg-gray-100 text-gray-600"}`}>
                        {comment.author.role.toLowerCase()}
                      </span>
                      {isOwn && <span className="text-xs text-gray-400">(you)</span>}
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{comment.content}</p>
                    <p className="text-xs text-gray-400 mt-1">{formatDateTime(comment.createdAt)}</p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Comment input */}
      <div className="px-6 py-4 border-t border-gray-200">
        <form onSubmit={handleSubmit} className="space-y-3">
          <Textarea
            placeholder="Leave a comment or feedback..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
          />
          <div className="flex justify-end">
            <Button type="submit" loading={loading} disabled={!content.trim()}>
              <Send className="h-4 w-4" /> Post Comment
            </Button>
          </div>
        </form>
      </div>
    </Card>
  );
}
