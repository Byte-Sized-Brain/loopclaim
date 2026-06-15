"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Ruler,
  Timer,
  Zap,
  MapPin,
  Link2,
  Check,
  Share2,
  Send,
  X,
  MessageCircle,
} from "lucide-react";
import { getUserColor } from "@/lib/user-colors";
import { toast } from "sonner";

interface ShareCardProps {
  territory: {
    id: string;
    display_name: string;
    username: string;
    area: number; // in m²
    geojson: GeoJSON.Polygon;
    created_at: string;
    center_lat: number;
    center_lng: number;
  };
  routePoints?: [number, number][]; // Original route points for drawing
  distanceKm?: number;
  durationMin?: number;
  onClose: () => void;
  open: boolean;
}

function formatPace(distanceKm: number, durationMin: number): string {
  if (distanceKm <= 0) return "0:00 /km";
  const paceMinPerKm = durationMin / distanceKm;
  const minutes = Math.floor(paceMinPerKm);
  const seconds = Math.round((paceMinPerKm - minutes) * 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")} /km`;
}

function formatArea(squareMeters: number): string {
  const sqKm = squareMeters / 1_000_000;
  if (sqKm < 1) {
    return `${(sqKm * 1000).toFixed(0)} m²`;
  }
  return `${sqKm.toFixed(2)} km²`;
}

function TerritorySvg({
  geojson,
  userId,
}: {
  geojson: GeoJSON.Polygon;
  userId: string;
}) {
  const userColor = getUserColor(userId);

  const svgContent = useMemo(() => {
    const coordinates = geojson.coordinates[0];
    if (!coordinates || coordinates.length < 3) return null;

    // Extract lng/lat pairs
    const points: [number, number][] = coordinates.map(
      (coord) => [coord[0], coord[1]] as [number, number]
    );

    // Find bounds
    const lngs = points.map((p) => p[0]);
    const lats = points.map((p) => p[1]);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);

    const lngRange = maxLng - minLng || 0.001;
    const latRange = maxLat - minLat || 0.001;

    // SVG dimensions with padding
    const padding = 20;
    const width = 300;
    const height = 200;
    const innerWidth = width - padding * 2;
    const innerHeight = height - padding * 2;

    // Convert geo coords to SVG coords
    const toSvgCoords = (lng: number, lat: number): [number, number] => {
      const x = ((lng - minLng) / lngRange) * innerWidth + padding;
      const y = ((maxLat - lat) / latRange) * innerHeight + padding; // Flip Y axis
      return [x, y];
    };

    // Create path
    const svgPoints = points.map((p) => toSvgCoords(p[0], p[1]));
    const pathD = svgPoints
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
      .join(" ") + " Z";

    return {
      pathD,
      startPoint: svgPoints[0],
      pathFill: userColor + "40", // 25% opacity
      pathStroke: userColor,
      padding,
      width,
      height,
      innerWidth,
      innerHeight,
    };
  }, [geojson, userId]);

  if (!svgContent) {
    return (
      <div className="w-[300px] h-[200px] flex items-center justify-center bg-muted/30 rounded-lg">
        <MapPin className="w-8 h-8 text-muted-foreground" />
      </div>
    );
  }

  // Generate grid lines
  const gridLines = [];
  for (let i = 0; i <= 4; i++) {
    const y = svgContent.padding + (svgContent.innerHeight / 4) * i;
    gridLines.push(
      <line
        key={`h-${i}`}
        x1={svgContent.padding}
        y1={y}
        x2={svgContent.width - svgContent.padding}
        y2={y}
        stroke="currentColor"
        strokeWidth="0.5"
        strokeOpacity="0.15"
      />
    );
    const x = svgContent.padding + (svgContent.innerWidth / 4) * i;
    gridLines.push(
      <line
        key={`v-${i}`}
        x1={x}
        y1={svgContent.padding}
        x2={x}
        y2={svgContent.height - svgContent.padding}
        stroke="currentColor"
        strokeWidth="0.5"
        strokeOpacity="0.15"
      />
    );
  }

  return (
    <svg
      viewBox={`0 0 ${svgContent.width} ${svgContent.height}`}
      className="w-full h-auto rounded-lg bg-muted/20 dark:bg-black/20"
      style={{ color: "currentColor" }}
    >
      {/* Grid pattern */}
      {gridLines}
      {/* Territory polygon */}
      <path
        d={svgContent.pathD}
        fill={svgContent.pathFill}
        stroke={svgContent.pathStroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Start point marker */}
      <circle
        cx={svgContent.startPoint[0]}
        cy={svgContent.startPoint[1]}
        r="6"
        fill="#22c55e"
        stroke="white"
        strokeWidth="2"
      />
      {/* Start label */}
      <text
        x={svgContent.startPoint[0] + 10}
        y={svgContent.startPoint[1] + 4}
        fontSize="10"
        fill="currentColor"
        className="text-muted-foreground"
      >
        Start
      </text>
    </svg>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Ruler;
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg bg-muted/40 p-3">
      <Icon className="w-5 h-5 text-emerald-600 dark:text-emerald-500" />
      <div className="text-lg font-bold text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

interface SocialButtonProps {
  icon: typeof Link2;
  label: string;
  href: string;
  colorClass: string;
  onClick?: () => void;
}

function SocialButton({
  icon: Icon,
  label,
  href,
  colorClass,
  onClick,
}: SocialButtonProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={`flex-1 gap-2 active:scale-95 transition-transform ${colorClass}`}
      onClick={onClick}
    >
      <Icon className="w-4 h-4" />
      {label}
    </Button>
  );
}

export default function ShareCard({
  territory,
  routePoints,
  distanceKm = 0,
  durationMin = 0,
  onClose,
  open,
}: ShareCardProps) {
  const [copied, setCopied] = useState(false);

  const shareText = `@${territory.username} just claimed ${formatArea(territory.area)} on LoopClaim!`;
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/territory/${territory.id}`
      : `/territory/${territory.id}`;

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "LoopClaim Territory",
          text: shareText,
          url: shareUrl,
        });
        return true;
      } catch {
        // User cancelled or error - fall through to alternatives
      }
    }
    return false;
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const handleWhatsApp = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareText + " " + shareUrl)}`,
      "_blank"
    );
  };

  const handleTelegram = () => {
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
      "_blank"
    );
  };

  const handleTwitter = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
      "_blank"
    );
  };

  const pace = formatPace(distanceKm, durationMin);
  const areaFormatted = formatArea(territory.area);

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center pb-2">
          <DialogTitle className="text-2xl">Territory Captured!</DialogTitle>
          <DialogDescription>
            @{territory.username} just claimed {areaFormatted}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Territory Shape SVG */}
          <div className="flex justify-center max-w-full overflow-hidden">
            <div className="w-full max-w-[300px]">
              <TerritorySvg geojson={territory.geojson} userId={territory.username} />
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <StatCard icon={MapPin} label="Area" value={areaFormatted} />
            <StatCard
              icon={Ruler}
              label="Distance"
              value={`${distanceKm.toFixed(1)} km`}
            />
            <StatCard icon={Timer} label="Time" value={`${Math.round(durationMin)} min`} />
            <StatCard icon={Zap} label="Pace" value={pace} />
          </div>

          {/* Share Buttons */}
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <SocialButton
                icon={Share2}
                label="Share"
                href="#"
                colorClass="bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600"
                onClick={handleNativeShare}
              />
            </div>

            <div className="flex gap-2">
              <SocialButton
                icon={MessageCircle}
                label="WhatsApp"
                href="#"
                colorClass="bg-[#25D366] hover:bg-[#25D366]/90 text-white border-[#25D366]"
                onClick={handleWhatsApp}
              />
              <SocialButton
                icon={Send}
                label="Telegram"
                href="#"
                colorClass="bg-[#0088cc] hover:bg-[#0088cc]/90 text-white border-[#0088cc]"
                onClick={handleTelegram}
              />
            </div>

            <div className="flex gap-2">
              <SocialButton
                icon={X}
                label="X / Twitter"
                href="#"
                colorClass="bg-black hover:bg-black/80 text-white border-black"
                onClick={handleTwitter}
              />
              <SocialButton
                icon={copied ? Check : Link2}
                label={copied ? "Copied!" : "Copy Link"}
                href="#"
                colorClass={`${
                  copied
                    ? "bg-emerald-600 hover:bg-emerald-600 text-white border-emerald-600"
                    : ""
                }`}
                onClick={handleCopyLink}
              />
            </div>
          </div>
        </div>

        {/* Done Button */}
        <div className="flex justify-center pt-2">
          <Button variant="outline" onClick={onClose} className="px-8">
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}