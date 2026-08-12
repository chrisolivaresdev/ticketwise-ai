export interface Ticket {
  id: string;
  customer_name: string;
  email: string;
  subject: string;
  description: string;
  category: string;
  urgency: "Low" | "Medium" | "High";
  sentiment: "Angry" | "Neutral" | "Happy";
  status: "Open" | "In Progress" | "Resolved";
  ai_draft_response: string | null;
  final_response: string | null;
  user_id: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}
