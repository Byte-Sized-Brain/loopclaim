"use client";

import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SponsorZone, SPONSOR_BRAND_COLORS } from "@/lib/sponsor-zones";
import { Lock, Copy, Check, ExternalLink, PartyPopper } from "lucide-react";
import { toast } from "sonner";

const STORAGE_KEY = "loopclaim_unlocks";

interface SponsorModalProps {
  zone: SponsorZone | null;
  open: boolean;
  onClose: () => void;
  onUnlock?: () => void;
}

export default function SponsorModal({ zone, open, onClose, onUnlock }: SponsorModalProps) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);

  // Check if zone is already unlocked on mount or zone change
  useEffect(() => {
    if (zone && open) {
      const unlocks = getUnlocks();
      const wasUnlocked = unlocks.includes(zone.id);
      setIsUnlocked(wasUnlocked);
      setShowCode(wasUnlocked);
    }
  }, [zone, open]);

  // Get unlocked zones from localStorage
  const getUnlocks = useCallback((): string[] => {
    if (typeof window === "undefined") return [];
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }, []);

  // Save unlock to localStorage
  const saveUnlock = useCallback((zoneId: string) => {
    const unlocks = getUnlocks();
    if (!unlocks.includes(zoneId)) {
      unlocks.push(zoneId);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(unlocks));
    }
  }, [getUnlocks]);

  // Handle mock unlock (demo mode)
  const handleUnlock = useCallback(() => {
    if (!zone) return;

    setIsUnlocking(true);

    // Simulate unlock animation
    setTimeout(() => {
      setIsUnlocked(true);
      saveUnlock(zone.id);
      setIsUnlocking(false);

      // Show the code after a brief delay
      setTimeout(() => {
        setShowCode(true);
      }, 400);

      // Trigger celebration toast
      toast.success(`🎉 Coupon unlocked for ${zone.brand_name}!`, {
        description: zone.coupon_description,
      });

      onUnlock?.();
    }, 1500);
  }, [zone, saveUnlock, onUnlock]);

  // Copy code to clipboard
  const copyCode = useCallback(() => {
    if (!zone) return;
    navigator.clipboard.writeText(zone.coupon_code).then(() => {
      setCopied(true);
      toast.success("Coupon code copied!");
      setTimeout(() => setCopied(false), 2000);
    });
  }, [zone]);

  // Reset state on close
  const handleClose = useCallback(() => {
    setShowCode(false);
    setIsUnlocking(false);
    onClose();
  }, [onClose]);

  if (!zone) return null;

  const brandColor = SPONSOR_BRAND_COLORS[zone.brand_name] || "#888888";

  return (
    <Dialog open={open} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-md">
        {/* Brand-colored header banner */}
        <div
          className="relative h-24 flex items-center justify-center overflow-hidden"
          style={{ backgroundColor: brandColor }}
        >
          {/* Celebration confetti */}
          {isUnlocked && (
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="absolute confetti-dot"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    backgroundColor: ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff6bff"][i % 5],
                    animationDelay: `${Math.random() * 0.5}s`,
                    animationDuration: `${0.8 + Math.random() * 0.5}s`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Lock/Unlocked icon */}
          <div
            className={`absolute transition-all duration-500 ${
              isUnlocking ? "scale-150 opacity-0" : isUnlocked ? "scale-0 opacity-0" : "scale-100 opacity-100"
            }`}
          >
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-4">
              <Lock className="w-10 h-10 text-white" />
            </div>
          </div>

          {/* Unlocked trophy */}
          {isUnlocked && (
            <div className="animate-unlock-scale">
              <div className="bg-white/20 backdrop-blur-sm rounded-full p-4">
                <PartyPopper className="w-10 h-10 text-white" />
              </div>
            </div>
          )}

          {/* Brand name badge */}
          <Badge
            className="absolute top-3 left-3 bg-white/20 backdrop-blur-sm border-0 text-white font-semibold"
          >
            Sponsor Zone
          </Badge>
        </div>

        <div className="p-5 space-y-4">
          {/* Title */}
          <DialogHeader className="text-center">
            <DialogTitle className="text-xl">
              {isUnlocked ? "🎉 Unlocked!" : `${zone.brand_name} Sponsor Zone`}
            </DialogTitle>
            <DialogDescription>
              {isUnlocked
                ? "Your exclusive coupon is ready!"
                : "Run through this zone to unlock your exclusive coupon!"}
            </DialogDescription>
          </DialogHeader>

          {/* Coupon reveal section */}
          <div className="relative">
            {/* Locked state */}
            {!isUnlocked && (
              <div className="text-center space-y-4">
                <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4">
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                    Complete a run through this zone to reveal your coupon code.
                  </p>
                  <Button
                    onClick={handleUnlock}
                    disabled={isUnlocking}
                    className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white font-semibold"
                  >
                    {isUnlocking ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                        Unlocking...
                      </>
                    ) : (
                      "Mock Unlock (Demo)"
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Unlocked state */}
            {isUnlocked && (
              <div className={`space-y-4 transition-all duration-500 ${showCode ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                {/* Coupon code box */}
                <div className="bg-emerald-950/40 rounded-lg border border-emerald-800 p-4">
                  <div className="mb-2 text-center text-xs font-medium text-emerald-400">
                    Your Coupon Code
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className="flex-1 rounded-lg border-2 border-dashed border-emerald-700 bg-gray-950 py-3 px-4 text-center font-mono text-2xl font-bold select-all"
                      style={{ color: brandColor }}
                    >
                      {zone.coupon_code}
                    </div>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={copyCode}
                      className="flex-shrink-0 h-12 w-12"
                    >
                      {copied ? (
                        <Check className="w-5 h-5 text-emerald-500" />
                      ) : (
                        <Copy className="w-5 h-5" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Coupon description */}
                <div className="text-center">
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {zone.coupon_description}
                  </p>
                </div>

                {/* Action buttons */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => toast.info("Share feature coming soon!")}
                  >
                    Share
                  </Button>
                  <Button
                    className="flex-1 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white"
                    onClick={() => window.open(`https://${zone.brand_name.toLowerCase().replace(" ", "")}.com`, "_blank")}
                  >
                    Shop Now
                    <ExternalLink className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CSS for confetti animation */}
        <style jsx>{`
          .confetti-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            animation: confetti-burst 1s ease-out forwards;
          }

          @keyframes confetti-burst {
            0% {
              transform: scale(0) translateY(0);
              opacity: 1;
            }
            50% {
              opacity: 1;
            }
            100% {
              transform: scale(1) translateY(-60px);
              opacity: 0;
            }
          }

          .animate-unlock-scale {
            animation: unlock-pop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
          }

          @keyframes unlock-pop {
            0% {
              transform: scale(0) rotate(-10deg);
              opacity: 0;
            }
            50% {
              transform: scale(1.2) rotate(5deg);
            }
            100% {
              transform: scale(1) rotate(0deg);
              opacity: 1;
            }
          }
        `}</style>
      </DialogContent>
    </Dialog>
  );
}