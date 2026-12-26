// Exact multi-pattern search over the UTF-8 spellings of distinct names.
// Index 0 is the root and also the null link. No host imports, paths, SQLite,
// model access or authority to decide whether a judgment is usable.
#![deny(unsafe_op_in_unsafe_fn)]
use std::cell::RefCell;
use std::collections::VecDeque;

#[derive(Default)]
struct Node {
    edge: u8,
    first: u32,
    next: u32,
    fail: u32,
    suffix: u32, // nearest terminal on the failure chain
    word: u32,   // one-based dictionary position
    seen: bool,
}
struct Matcher {
    root: [u32; 256],
    nodes: Vec<Node>,
    terminals: Vec<u32>,
    results: Vec<u32>,
    input: Vec<u8>,
}
impl Matcher {
    fn new() -> Self {
        Self {
            root: [0; 256],
            nodes: vec![Node::default()],
            terminals: vec![],
            results: vec![],
            input: vec![],
        }
    }

    fn child(&self, parent: u32, byte: u8) -> u32 {
        if parent == 0 {
            return self.root[byte as usize];
        }
        let mut i = self.nodes[parent as usize].first;
        while i != 0 && self.nodes[i as usize].edge != byte {
            i = self.nodes[i as usize].next;
        }
        i
    }

    fn advance(&self, mut parent: u32, byte: u8) -> u32 {
        loop {
            let child = self.child(parent, byte);
            if child != 0 || parent == 0 {
                return child;
            }
            parent = self.nodes[parent as usize].fail;
        }
    }

    fn compile(&mut self) {
        // JS supplies [little-endian byte length, UTF-8 bytes] records once
        // per base dictionary. NUL is ordinary data, never a separator.
        self.nodes.truncate(1);
        self.nodes[0] = Node::default();
        self.root.fill(0);
        self.terminals.clear();
        self.results.clear();
        let mut pos = 0;
        while pos < self.input.len() {
            let size = u32::from_le_bytes(self.input[pos..pos + 4].try_into().unwrap()) as usize;
            pos += 4;
            let mut parent = 0;
            for &byte in &self.input[pos..pos + size] {
                let mut i = self.child(parent, byte);
                if i == 0 {
                    i = self.nodes.len() as u32;
                    let next = self.nodes[parent as usize].first;
                    self.nodes.push(Node { edge: byte, next, ..Node::default() });
                    self.nodes[parent as usize].first = i;
                    if parent == 0 {
                        self.root[byte as usize] = i;
                    }
                }
                parent = i;
            }
            self.terminals.push(parent);
            self.nodes[parent as usize].word = self.terminals.len() as u32;
            pos += size;
        }
        let mut queue = VecDeque::from([0u32]);
        while let Some(parent) = queue.pop_front() {
            let mut i = self.nodes[parent as usize].first;
            while i != 0 {
                if parent != 0 {
                    let fail = self.advance(self.nodes[parent as usize].fail, self.nodes[i as usize].edge);
                    let node = &self.nodes[fail as usize];
                    let suffix = if node.word == 0 { node.suffix } else { fail };
                    self.nodes[i as usize].fail = fail;
                    self.nodes[i as usize].suffix = suffix;
                }
                queue.push_back(i);
                i = self.nodes[i as usize].next;
            }
        }
        self.input.fill(0);
    }

    fn scan(&mut self) {
        for word in self.results.drain(..) {
            self.nodes[self.terminals[word as usize] as usize].seen = false;
        }
        let mut state = 0;
        for &byte in &self.input {
            state = self.advance(state, byte);
            let mut i = state;
            // A terminal seen earlier implies all its suffixes were seen too.
            while i != 0 {
                let node = &mut self.nodes[i as usize];
                if node.seen {
                    break;
                }
                if node.word != 0 {
                    node.seen = true;
                    self.results.push(node.word - 1);
                }
                i = node.suffix;
            }
        }
        self.input.fill(0);
    }
}

thread_local! { static INDEX: RefCell<Matcher> = RefCell::new(Matcher::new()); }

// One synchronous caller per instance. Addresses expire on the next call.
// The JS side reacquires memory.buffer after every potentially growing call.
#[unsafe(no_mangle)]
pub extern "C" fn reserve(size: usize) -> *mut u8 {
    INDEX.with_borrow_mut(|m| {
        m.input.resize(size, 0);
        m.input.as_mut_ptr()
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn compile() {
    INDEX.with_borrow_mut(Matcher::compile);
}
#[unsafe(no_mangle)]
pub extern "C" fn scan() -> usize {
    INDEX.with_borrow_mut(|m| {
        m.scan();
        m.results.len()
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn results() -> *const u32 {
    INDEX.with_borrow(|m| m.results.as_ptr())
}
