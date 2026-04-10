# Smart Log Merger & Analyzer with Huffman Compression
**DAA Project | C++ Backend + Node.js Middleware + HTML/CSS/JS Frontend**

---

## 📁 Project Structure
```
/project
├── backend/
│   ├── log_processor.cpp    ← C++ core engine (algorithms)
│   └── log_processor        ← Compiled binary (after build)
├── frontend/
│   └── index.html           ← Website (HTML + CSS + JS)
├── server/
│   ├── server.js            ← Node.js middleware
│   └── package.json
├── logs/
│   ├── server1.log          ← Sample log file 1
│   ├── server2.log          ← Sample log file 2
│   └── server3.log          ← Sample log file 3
├── output/                  ← (processed output stored here)
└── README.md
```

---

## ⚙️ Algorithms

| Algorithm | Use Case | Time Complexity | Why Used |
|-----------|----------|-----------------|----------|
| **Min-Heap (Priority Queue)** | K-Way merge of log files | O(N log K) | Efficiently merges K files without loading all into memory |
| **Hash Set / Hash Map** | Deduplication & frequency count | O(N) average | O(1) lookup makes it fast for large datasets |
| **Huffman Coding** | Lossless compression | O(C log C) | Greedy, provably optimal prefix-free code for any input |

---

## 🚀 Setup & Run

### Step 1: Compile C++ Backend
```bash
cd project/backend
g++ -std=c++17 -O2 -o log_processor log_processor.cpp
```

### Step 2: Install Node.js Dependencies
```bash
cd project/server
npm install
```

### Step 3: Start the Server
```bash
node server.js
```

### Step 4: Open Browser
Visit `http://localhost:3000`

---

## 🎤 Viva Talking Points

**Q: Why Min-Heap for merging?**
A: K-Way merge is a classic use of min-heaps. We push the first line from each file into the heap. At each step, the heap gives us the globally minimum (sorted) entry in O(log K). This is optimal — no sorting algorithm on N items can beat O(N log N), but with K-Way merge we achieve O(N log K) which is faster when K << N.

**Q: Why Huffman for compression?**
A: Huffman coding is a greedy algorithm. At each step, it merges the two lowest-frequency nodes. It's been proven that this greedy choice leads to an optimal prefix-free code — no other such code produces a shorter compressed output for the same character frequencies.

**Q: What's the advantage of hashing over sorting for deduplication?**
A: Sorting takes O(N log N) and requires a comparison. Hashing gives O(N) average time with O(1) per insert/lookup. For log deduplication, average-case performance is what matters in practice.
