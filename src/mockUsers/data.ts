// Simple in-memory database simulation
export interface User {
  id: number;
  name: string;
  email: string;
}

const mockUsers: Record<number, User> = {
  1: { id: 1, name: "John Doe", email: "john@example.com" },
  2: { id: 2, name: "Jane Smith", email: "jane@example.com" },
  3: { id: 3, name: "Alice Johnson", email: "alice@example.com" },
};

export function addUser(user: User): void {
  if (mockUsers[user.id]) {
    throw new Error("User already exists");
  }
  mockUsers[user.id] = user;
}

export function getUser(id: number): User {
  const user = mockUsers[id];
  if (!user) {
    throw new Error("User not found");
  }
  return user;
}

export function removeUser(id: number): void {
  if (!mockUsers[id]) {
    throw new Error("User not found");
  }
  delete mockUsers[id];
}

export function updateUser(id: number, user: User): void {
  if (!mockUsers[id]) {
    throw new Error("User not found");
  }
  mockUsers[id] = user;
}
