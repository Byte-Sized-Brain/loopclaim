"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, MapPin, Route, Clock, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { parseGPX, isValidGPXFile, readFileAsText, GPXParseResult } from "@/lib/gpx-parser";
import { isLoopClosed, coordsToGeoJSONPolygon, calculatePolygonArea, haversineDistance } from "@/lib/geometry";
import { claimTerritory } from "@/lib/territory-api";
import { useAuth } from "@/lib/auth-context";

interface GPXUploadProps {
  onTerritoryClaimed?: () => void;
}

export default function GPXUpload({ onTerritoryClaimed }: GPXUploadProps) {
  const [open, setOpen] = useState(false);
  const [gpxData, setGpxData] = useState<GPXParseResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();

  const handleFileSelect = useCallback(async (file: File) => {
    setIsProcessing(true);
    setGpxData(null);

    try {
      // Validate file extension
      if (!isValidGPXFile(file)) {
        toast.error("Invalid file type", {
          description: "Please select a .gpx file",
        });
        return;
      }

      // Read file content
      const content = await readFileAsText(file);

      // Parse GPX
      const parsed = parseGPX(content);
      setGpxData(parsed);

      // Check if loop is closed
      const closed = isLoopClosed(parsed.points);
      if (!closed) {
        toast.warning("Route is not closed", {
          description: "The route does not form a complete loop. You can still preview but cannot claim it as territory.",
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to parse GPX file";
      toast.error("Parse error", {
        description: message,
      });
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        handleFileSelect(file);
      }
    },
    [handleFileSelect]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const file = e.dataTransfer.files?.[0];
      if (file) {
        handleFileSelect(file);
      }
    },
    [handleFileSelect]
  );

  const handleClaimTerritory = useCallback(async () => {
    if (!user || !gpxData) return;

    // Validate loop closure
    const closed = isLoopClosed(gpxData.points);
    if (!closed) {
      toast.error("Cannot claim territory", {
        description: "The route must form a closed loop to claim territory",
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Calculate area
      const areaM2 = calculatePolygonArea(gpxData.points);

      // Calculate center
      const lats = gpxData.points.map((p) => p[1]);
      const lngs = gpxData.points.map((p) => p[0]);
      const center_lat = (Math.min(...lats) + Math.max(...lats)) / 2;
      const center_lng = (Math.min(...lngs) + Math.max(...lngs)) / 2;

      // Create GeoJSON polygon
      const geojsonPoly = coordsToGeoJSONPolygon(gpxData.points);

      // Claim territory
      await claimTerritory({
        user_id: user.id,
        username: user.username,
        display_name: user.username,
        geojson: geojsonPoly,
        area: areaM2,
        center_lat,
        center_lng,
        name: gpxData.name,
      });

      toast.success("Territory claimed!", {
        description: `${gpxData.name} - ${(areaM2 / 1_000_000).toFixed(3)} km²`,
      });

      // Close dialog and refresh
      setOpen(false);
      setGpxData(null);
      onTerritoryClaimed?.();
    } catch (err) {
      console.error("Error claiming territory:", err);
      toast.error("Failed to claim territory", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [user, gpxData, onTerritoryClaimed]);

  const handleClose = useCallback(() => {
    setOpen(false);
    setGpxData(null);
    setIsDragging(false);
  }, []);

  const formatDistance = (meters: number) => {
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(2)} km`;
    }
    return `${meters.toFixed(0)} m`;
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const loopClosed = gpxData ? isLoopClosed(gpxData.points) : false;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-700 bg-gray-900/90 shadow-lg backdrop-blur-sm transition-transform active:scale-95 sm:h-10 sm:w-10"
        title="Upload GPX"
      >
        <Upload className="w-5 h-5" />
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload GPX Route</DialogTitle>
          <DialogDescription>
            Upload a GPX file to claim territory based on your route
          </DialogDescription>
        </DialogHeader>

        {/* File drop zone */}
        {!gpxData && (
          <div
            className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
              isDragging
                ? "border-emerald-500 bg-emerald-500/10"
                : "border-gray-300 dark:border-gray-600 hover:border-emerald-400"
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload
              className={`w-12 h-12 mx-auto mb-4 ${
                isDragging ? "text-emerald-500" : "text-gray-400"
              }`}
            />
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
              Drag and drop your GPX file here, or click to browse
            </p>
            <p className="text-xs text-gray-400">
              Supports .gpx files from Strava, Garmin, and other apps
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".gpx"
              className="hidden"
              onChange={handleFileInputChange}
            />
          </div>
        )}

        {/* Processing state */}
        {isProcessing && !gpxData && (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm text-gray-500">Processing GPX file...</p>
          </div>
        )}

        {/* GPX data preview */}
        {gpxData && (
          <div className="space-y-4">
            {/* Route info */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Route className="w-4 h-4 text-emerald-600" />
                <span className="font-medium">{gpxData.name}</span>
                {loopClosed && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 ml-auto" />
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <div>
                    <div className="text-gray-500 text-xs">Track Points</div>
                    <div className="font-medium">{gpxData.points.length}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Route className="w-4 h-4 text-gray-400" />
                  <div>
                    <div className="text-gray-500 text-xs">Distance</div>
                    <div className="font-medium">{formatDistance(gpxData.distance)}</div>
                  </div>
                </div>

                {gpxData.duration && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <div>
                      <div className="text-gray-500 text-xs">Duration</div>
                      <div className="font-medium">{formatDuration(gpxData.duration)}</div>
                    </div>
                  </div>
                )}

                {gpxData.elevation && gpxData.elevation.length > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 flex items-center justify-center text-gray-400">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="w-4 h-4"
                      >
                        <path d="M3 17l6-6 4 4 8-8" />
                        <path d="M17 7h4v4" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-gray-500 text-xs">Elevation Gain</div>
                      <div className="font-medium">
                        {Math.round(
                          gpxData.elevation.reduce((acc, ele, i) => {
                            if (i === 0) return 0;
                            const diff = ele - gpxData.elevation![i - 1];
                            return acc + (diff > 0 ? diff : 0);
                          }, 0)
                        )}{" "}
                        m
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Loop status warning */}
            {!loopClosed && (
              <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-amber-700 dark:text-amber-400">
                    Route is not closed
                  </p>
                  <p className="text-amber-600/80 dark:text-amber-500/80">
                    The first and last points are{" "}
                    {formatDistance(
                      haversineDistance(gpxData.points[0], gpxData.points[gpxData.points.length - 1])
                    )}{" "}
                    apart. Close the loop to claim territory.
                  </p>
                </div>
              </div>
            )}

            {/* Route description preview */}
            <div className="text-sm text-gray-500">
              <p>
                Start:{" "}
                <span className="font-mono text-xs">
                  {gpxData.points[0][1].toFixed(5)}, {gpxData.points[0][0].toFixed(5)}
                </span>
              </p>
              <p>
                End:{" "}
                <span className="font-mono text-xs">
                  {gpxData.points[gpxData.points.length - 1][1].toFixed(5)},{" "}
                  {gpxData.points[gpxData.points.length - 1][0].toFixed(5)}
                </span>
              </p>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          {gpxData ? (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                onClick={handleClaimTerritory}
                disabled={!loopClosed || isProcessing}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {isProcessing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Claiming...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Claim Territory
                  </>
                )}
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={handleClose}>
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}