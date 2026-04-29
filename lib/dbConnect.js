// File-based storage - no MongoDB needed for MVP
export default async function dbConnect() {
  // This is a mock database connection for file-based storage
  // Returns true immediately since we're using JSON files
  return true;
}