export interface User {
  id: string;
  nickname: string;
  lat: number | null;
  lng: number | null;
  location_updated_at: string | null;
  created_at: string;
}

export interface FriendRelation {
  id: string;
  user_id: string;
  friend_id: string;
  created_at: string;
}

export interface FriendWithUser extends FriendRelation {
  friend: User;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  sender?: User;
}

export interface PlaceCandidate {
  id: string;
  place_name: string;
  category_name: string;
  x: string; // lng
  y: string; // lat
  road_address_name?: string;
  address_name?: string;
  phone?: string;
}

export interface Recommendation {
  place_name: string;
  place_lat: number;
  place_lng: number;
  category: string;
  score: number;
  avg_distance: number;
  distance_diff: number;
  distance_a: number;
  distance_b: number;
  road_address?: string;
  phone?: string;
}

export interface CurrentUser {
  id: string;
  nickname: string;
}
