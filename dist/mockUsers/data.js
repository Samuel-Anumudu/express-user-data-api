"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addUser = addUser;
exports.getUser = getUser;
exports.removeUser = removeUser;
exports.updateUser = updateUser;
const mockUsers = {
    1: { id: 1, name: "John Doe", email: "john@example.com" },
    2: { id: 2, name: "Jane Smith", email: "jane@example.com" },
    3: { id: 3, name: "Alice Johnson", email: "alice@example.com" },
};
function addUser(user) {
    if (mockUsers[user.id]) {
        throw new Error("User already exists");
    }
    mockUsers[user.id] = user;
}
function getUser(id) {
    const user = mockUsers[id];
    if (!user) {
        throw new Error("User not found");
    }
    return user;
}
function removeUser(id) {
    if (!mockUsers[id]) {
        throw new Error("User not found");
    }
    delete mockUsers[id];
}
function updateUser(id, user) {
    if (!mockUsers[id]) {
        throw new Error("User not found");
    }
    mockUsers[id] = user;
}
//# sourceMappingURL=data.js.map