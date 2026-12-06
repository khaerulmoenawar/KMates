import {
  ArrowUpDown,
  BadgeCheck,
  Brain,
  Bug,
  CircleDot,
  Clock,
  Crown,
  Dices,
  Eye,
  Flag,
  Globe,
  Grid3X3,
  Heart,
  Landmark,
  Layers,
  MessageSquareText,
  Moon,
  Palette,
  Pencil,
  Search,
  Shield,
  Skull,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  VenetianMask,
  Waves,
} from "lucide-react";
import type { GameCatalogEntry } from "@/types/game";

interface GameIconProps {
  name: GameCatalogEntry["iconName"];
  className?: string;
}

export function GameIcon({ name, className = "w-5 h-5" }: GameIconProps) {
  switch (name) {
    case "mask":
      return <VenetianMask className={className} />;
    case "grid":
      return <Grid3X3 className={className} />;
    case "palette":
      return <Palette className={className} />;
    case "ladder":
      return <TrendingUp className={className} />;
    case "dice":
      return <Dices className={className} />;
    case "moon":
      return <Moon className={className} />;
    case "shield":
      return <Shield className={className} />;
    case "clock":
      return <Clock className={className} />;
    case "search":
      return <Search className={className} />;
    case "eye":
      return <Eye className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "waves":
      return <Waves className={className} />;
    case "message":
      return <MessageSquareText className={className} />;
    case "pencil":
      return <Pencil className={className} />;
    case "theater":
      return <VenetianMask className={className} />;
    case "users":
      return <Users className={className} />;
    case "bug":
      return <Bug className={className} />;
    case "crown":
      return <Crown className={className} />;
    case "skull":
      return <Skull className={className} />;
    case "heart":
      return <Heart className={className} />;
    case "trophy":
      return <Trophy className={className} />;
    case "cards":
      return <Layers className={className} />;
    case "circle-dot":
      return <CircleDot className={className} />;
    case "flag":
      return <Flag className={className} />;
    case "globe":
      return <Globe className={className} />;
    case "badge":
      return <BadgeCheck className={className} />;
    case "landmark":
      return <Landmark className={className} />;
    case "brain":
      return <Brain className={className} />;
    case "arrow-up-down":
      return <ArrowUpDown className={className} />;
  }
}
