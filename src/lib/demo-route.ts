/**
 * Pre-defined demo route forming an irregular loop around lower Manhattan
 * 28 points creating a realistic running route
 */
export const DEMO_ROUTE: [number, number][] = [
  [-74.0100, 40.7128], // City Hall area
  [-74.0120, 40.7140], // Walking north on Broadway
  [-74.0135, 40.7155], 
  [-74.0110, 40.7175], // Cutting inland
  [-74.0080, 40.7160], // Moving east
  [-74.0055, 40.7145], 
  [-74.0030, 40.7155], // Near Wall Street
  [-74.0020, 40.7170], 
  [-74.0035, 40.7190], // Moving north along east side
  [-74.0055, 40.7205], 
  [-74.0045, 40.7225], // Cutting through FiDi
  [-74.0070, 40.7240], 
  [-74.0095, 40.7230], // Moving northwest
  [-74.0120, 40.7250], 
  [-74.0140, 40.7235], // Heading north
  [-74.0125, 40.7215], 
  [-74.0100, 40.7200], // Back towards midtown-ish
  [-74.0080, 40.7185], 
  [-74.0065, 40.7165], // Tracing back south
  [-74.0045, 40.7150], 
  [-74.0055, 40.7135], 
  [-74.0080, 40.7120], // Near Brooklyn Bridge area
  [-74.0105, 40.7125], 
  [-74.0125, 40.7120], 
  [-74.0140, 40.7105], // Moving south along west side
  [-74.0130, 40.7085], 
  [-74.0110, 40.7100], // Loop back
  [-74.0100, 40.7128], // Back to start - closes the loop
];

/**
 * Route metadata
 */
export const DEMO_ROUTE_INFO = {
  name: "Lower Manhattan Loop",
  city: "New York City",
  estimatedDistance: 5.2, // km
  estimatedTime: 25, // minutes (not animation time)
};