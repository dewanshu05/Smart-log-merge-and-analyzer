#include <bits/stdc++.h>
#include <nlohmann/json.hpp>
using namespace std;
using json = nlohmann::json;

// Huffman Node
struct Node {
    char ch;
    int freq;
    Node *left, *right;
    Node(char c, int f) {
        ch = c;
        freq = f;
        left = right = nullptr;
    }
};

// Comparator for priority queue
struct compare {
    bool operator()(Node* l, Node* r) {
        return l->freq > r->freq;
    }
};

// Generate Huffman codes recursively
void generateCodes(Node* root, string code, unordered_map<char,string>& huffmanCode) {
    if (!root) return;
    if (!root->left && !root->right) {
        huffmanCode[root->ch] = code;
        return;
    }
    generateCodes(root->left, code + "0", huffmanCode);
    generateCodes(root->right, code + "1", huffmanCode);
}

int main(int argc, char* argv[]) {
    vector<string> mergedLogs;
    unordered_set<string> seen;
    vector<string> dedupLogs;

    // Read all log files passed as arguments
    for (int i = 1; i < argc; i++) {
        ifstream in(argv[i]);
        string line;
        while (getline(in, line)) {
            mergedLogs.push_back(line);
            if (seen.find(line) == seen.end()) {
                dedupLogs.push_back(line);
                seen.insert(line);
            }
        }
    }

    // Build frequency map for Huffman coding
    unordered_map<char,int> freq;
    for (auto &line : mergedLogs) {
        for (char c : line) {
            freq[c]++;
        }
    }

    // Build Huffman tree
    priority_queue<Node*, vector<Node*>, compare> pq;
    for (auto &p : freq) {
        pq.push(new Node(p.first, p.second));
    }
    while (pq.size() > 1) {
        Node* left = pq.top(); pq.pop();
        Node* right = pq.top(); pq.pop();
        Node* sum = new Node('\0', left->freq + right->freq);
        sum->left = left;
        sum->right = right;
        pq.push(sum);
    }

    // Generate Huffman codes
    unordered_map<char,string> huffmanCode;
    generateCodes(pq.top(), "", huffmanCode);

    // Estimate compressed size
    long long compressedSize = 0;
    for (auto &line : mergedLogs) {
        for (char c : line) {
            compressedSize += huffmanCode[c].size();
        }
    }

    // Prepare JSON output
    json result;
    result["totalLogs"] = mergedLogs.size();
    result["mergedLogs"] = mergedLogs;
    result["deduplicatedLogs"] = dedupLogs;
    result["compressedSize"] = compressedSize;

    // Frequency map
    json freqJson;
    for (auto &p : freq) {
        string key(1, p.first);
        freqJson[key] = p.second;
    }
    result["frequency"] = freqJson;

    // Huffman codes
    json codeJson;
    for (auto &p : huffmanCode) {
        string key(1, p.first);
        codeJson[key] = p.second;
    }
    result["huffmanCodes"] = codeJson;

    cout << result.dump() << endl;
    return 0;
}
