import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Button } from "@/components/ui/button";
import {
  Download,
  Copy,
  Trash2,
  FileText,
  Bold,
  Italic,
  Heading,
  Link,
  Code,
  List,
  Maximize2,
  Minimize2,
  FileCode,
  Image,
  ListOrdered,
  Upload,
  Save,
  LogOut,
  LogIn,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { db, auth, googleProvider } from "@/lib/firebase";
import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  doc,
  updateDoc,
  where,
} from "firebase/firestore";
import { Input } from "@/components/ui/input";
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const defaultMarkdown = `# Welcome to Markdown Editor

This is a **simple** and *elegant* markdown editor with powerful features.

## Features

- 📝 Live preview
- 🎨 Resizable panels
- 💾 Download markdown
- 📋 Copy to clipboard
- 🧮 Word & character count
- ✨ Clean, elegant design

### Code Example

\`\`\`javascript
const hello = "world";
console.log(hello);
\`\`\`

### Lists

1. First item
2. Second item
3. Third item

- Bullet point
- Another point

### Tables

| Feature | Status |
|---------|--------|
| Live Preview | ✅ |
| Export | ✅ |
| Copy | ✅ |

> "Simplicity is the ultimate sophistication." - Leonardo da Vinci

---

[Learn more about Markdown](https://www.markdownguide.org/)
`;

const MarkdownEditor = () => {
  const [markdown, setMarkdown] = useState(() => {
    const saved = localStorage.getItem("markdown-content");
    return saved || defaultMarkdown;
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [savedFiles, setSavedFiles] = useState<
    Array<{ id: string; name: string; content: string; timestamp: number }>
  >([]);
  const [currentFileId, setCurrentFileId] = useState<string | null>(null);
  const [currentFileName, setCurrentFileName] = useState<string>("Untitled");
  const [user, setUser] = useState<User | null>(null);
  const { toast } = useToast();

  const fetchSavedFiles = async () => {
    if (!user) return;
    try {
      const q = query(
        collection(db, "markdownFiles"),
        where("userId", "==", user.uid)
        // orderBy("timestamp", "desc")
      );
      const querySnapshot = await getDocs(q);
      const files = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        name: doc.data().name,
        content: doc.data().content,
        timestamp: doc.data().timestamp,
      }));
      console.log("Fetched files:", files);
      setSavedFiles(files);
    } catch (error) {
      console.error("Error fetching files:", error);
      toast({
        title: "Error",
        description:
          "Failed to fetch saved files. Please check Firebase configuration.",
        variant: "destructive",
      });
    }
  };

  // Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      fetchSavedFiles();
    } else {
      setSavedFiles([]);
    }
  }, [user]);

  // Auto-save to localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem("markdown-content", markdown);
    }, 1000);
    return () => clearTimeout(timer);
  }, [markdown]);

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      toast({
        title: "Success",
        description: "Successfully signed in with Google!",
      });
    } catch (error) {
      console.error("Error signing in:", error);
      toast({
        title: "Error",
        description: "Failed to sign in with Google.",
        variant: "destructive",
      });
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setMarkdown(defaultMarkdown);
      setCurrentFileId(null);
      setCurrentFileName("Untitled");
      toast({
        title: "Logged out",
        description: "You have been signed out.",
      });
    } catch (error) {
      console.error("Error signing out:", error);
      toast({
        title: "Error",
        description: "Failed to sign out.",
        variant: "destructive",
      });
    }
  };

  const handleSaveToFirebase = async () => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to save files.",
        variant: "destructive",
      });
      return;
    }
    try {
      if (currentFileId) {
        // Update existing file
        const fileRef = doc(db, "markdownFiles", currentFileId);
        await updateDoc(fileRef, {
          content: markdown,
          timestamp: Date.now(),
        });
        toast({
          title: "Saved",
          description: `"${currentFileName}" has been updated.`,
        });
      } else {
        // Create new file
        const docRef = await addDoc(collection(db, "markdownFiles"), {
          name: currentFileName,
          content: markdown,
          timestamp: Date.now(),
          userId: user.uid,
          userEmail: user.email,
        });
        setCurrentFileId(docRef.id);
        toast({
          title: "Saved",
          description: `"${currentFileName}" has been saved to Firebase.`,
        });
      }
      await fetchSavedFiles();
    } catch (error) {
      console.error("Error saving to Firebase:", error);
      toast({
        title: "Error",
        description:
          "Failed to save to Firebase. Please check your configuration.",
        variant: "destructive",
      });
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.name.endsWith(".md") || file.name.endsWith(".txt"))) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const content = e.target?.result as string;
        setMarkdown(content);
        setCurrentFileName(file.name.replace(/\.(md|txt)$/, ""));
        setCurrentFileId(null);
        toast({
          title: "Uploaded",
          description: `"${file.name}" has been loaded.`,
        });
      };
      reader.readAsText(file);
    } else {
      toast({
        title: "Error",
        description: "Please upload a .md or .txt file.",
        variant: "destructive",
      });
    }
  };

  const handleLoadFile = (fileId: string) => {
    const file = savedFiles.find((f) => f.id === fileId);
    if (file) {
      setMarkdown(file.content);
      setCurrentFileId(file.id);
      setCurrentFileName(file.name);
      toast({
        title: "Loaded",
        description: `"${file.name}" has been loaded.`,
      });
    }
  };

  const wordCount = markdown
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length;
  const charCount = markdown.length;

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "document.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({
      title: "Downloaded",
      description: "Your markdown file has been downloaded.",
    });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(markdown);
    toast({
      title: "Copied",
      description: "Markdown copied to clipboard.",
    });
  };

  const handleClear = () => {
    setMarkdown("");
    toast({
      title: "Cleared",
      description: "Editor has been cleared.",
    });
  };

  const handleExportHTML = () => {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Exported Markdown</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; line-height: 1.6; }
    code { background: #f4f4f4; padding: 2px 6px; border-radius: 3px; }
    pre { background: #f4f4f4; padding: 10px; border-radius: 5px; overflow-x: auto; }
    blockquote { border-left: 4px solid #ddd; padding-left: 16px; color: #666; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
  </style>
</head>
<body>
${markdown}
</body>
</html>`;
    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "document.html";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({
      title: "Exported",
      description: "HTML file has been downloaded.",
    });
  };

  const insertMarkdown = (
    before: string,
    after: string = "",
    placeholder: string = ""
  ) => {
    const textarea = document.querySelector("textarea");
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = markdown.substring(start, end) || placeholder;
    const newText =
      markdown.substring(0, start) +
      before +
      selectedText +
      after +
      markdown.substring(end);

    setMarkdown(newText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + before.length,
        start + before.length + selectedText.length
      );
    }, 0);
  };

  return (
    <div
      className={`flex flex-col bg-background ${
        isFullscreen ? "fixed inset-0 z-50" : "h-screen w-screen"
      }`}
    >
      <header className="border-b-2 border-border px-6 py-4 bg-background">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <FileText className="w-8 h-8 text-foreground" strokeWidth={2.5} />
            <h1 className="text-2xl font-bold text-foreground tracking-tight">
              MARKDOWN EDITOR
            </h1>
            <div className="h-6 w-px bg-border mx-2" />
            {user && (
              <Input
                type="text"
                value={currentFileName}
                onChange={(e) => setCurrentFileName(e.target.value)}
                className="w-48 h-9 border-2 border-border focus-visible:ring-2 focus-visible:ring-foreground"
                placeholder="File name"
              />
            )}
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Avatar className="h-8 w-8 border-2 border-border">
                  <AvatarImage
                    src={user.photoURL || undefined}
                    alt={user.displayName || "User"}
                  />
                  <AvatarFallback className="bg-foreground text-background font-bold">
                    {user.displayName?.[0] || user.email?.[0] || "U"}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-semibold text-foreground max-w-[150px] truncate">
                  {user.displayName || user.email}
                </span>
                <div className="h-6 w-px bg-border mx-1" />
                <Input
                  type="file"
                  accept=".md,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    document.getElementById("file-upload")?.click()
                  }
                  className="gap-2 font-semibold border-2 hover:bg-foreground hover:text-background transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  Upload
                </Button>
                {savedFiles && (
                  <Select
                    onValueChange={handleLoadFile}
                    value={currentFileId || undefined}
                  >
                    <SelectTrigger className="w-40 h-9 border-2 font-semibold">
                      <SelectValue placeholder="Saved Files" />
                    </SelectTrigger>
                    <SelectContent className="border-2">
                      {savedFiles.map((file) => (
                        <SelectItem key={file.id} value={file.id}>
                          {file.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSaveToFirebase}
                  className="gap-2 font-semibold border-2 hover:bg-foreground hover:text-background transition-colors"
                >
                  <Save className="w-4 h-4" />
                  Save
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopy}
                  className="gap-2 font-semibold border-2 hover:bg-foreground hover:text-background transition-colors"
                >
                  <Copy className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  className="gap-2 font-semibold border-2 hover:bg-foreground hover:text-background transition-colors"
                >
                  <Download className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportHTML}
                  className="gap-2 font-semibold border-2 hover:bg-foreground hover:text-background transition-colors"
                >
                  <FileCode className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClear}
                  className="gap-2 font-semibold border-2 hover:bg-destructive hover:text-background transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="gap-2 font-semibold border-2 hover:bg-foreground hover:text-background transition-colors"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="gap-2 font-semibold border-2 hover:bg-destructive hover:text-background transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <Button
                variant="default"
                size="sm"
                onClick={handleGoogleLogin}
                className="gap-2 font-semibold border-2"
              >
                <LogIn className="w-4 h-4" />
                Sign in with Google
              </Button>
            )}
          </div>
        </div>
      </header>

      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={50} minSize={30}>
          <div className="h-full flex flex-col bg-background">
            <div className="border-b-2 border-border px-6 py-3 bg-muted flex items-center justify-between">
              <h2 className="text-xs font-bold text-foreground uppercase tracking-widest">
                Editor
              </h2>
              <div className="text-xs text-muted-foreground font-bold uppercase tracking-wide">
                {wordCount} words · {charCount} chars
              </div>
            </div>
            <div className="border-b-2 border-border px-4 py-2.5 bg-background flex items-center gap-1 flex-wrap">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => insertMarkdown("**", "**", "bold text")}
                className="h-8 px-3 hover:bg-foreground hover:text-background transition-colors"
                title="Bold"
              >
                <Bold className="w-4 h-4" strokeWidth={2.5} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => insertMarkdown("*", "*", "italic text")}
                className="h-8 px-3 hover:bg-foreground hover:text-background transition-colors"
                title="Italic"
              >
                <Italic className="w-4 h-4" strokeWidth={2.5} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => insertMarkdown("\n## ", "", "Heading")}
                className="h-8 px-3 hover:bg-foreground hover:text-background transition-colors"
                title="Heading"
              >
                <Heading className="w-4 h-4" strokeWidth={2.5} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => insertMarkdown("[", "](url)", "link text")}
                className="h-8 px-3 hover:bg-foreground hover:text-background transition-colors"
                title="Link"
              >
                <Link className="w-4 h-4" strokeWidth={2.5} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  insertMarkdown("![alt text](", ")", "image-url.jpg")
                }
                className="h-8 px-3 hover:bg-foreground hover:text-background transition-colors"
                title="Image"
              >
                <Image className="w-4 h-4" strokeWidth={2.5} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => insertMarkdown("`", "`", "code")}
                className="h-8 px-3 hover:bg-foreground hover:text-background transition-colors"
                title="Code"
              >
                <Code className="w-4 h-4" strokeWidth={2.5} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => insertMarkdown("\n- ", "", "list item")}
                className="h-8 px-3 hover:bg-foreground hover:text-background transition-colors"
                title="Bullet List"
              >
                <List className="w-4 h-4" strokeWidth={2.5} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => insertMarkdown("\n1. ", "", "list item")}
                className="h-8 px-3 hover:bg-foreground hover:text-background transition-colors"
                title="Numbered List"
              >
                <ListOrdered className="w-4 h-4" strokeWidth={2.5} />
              </Button>
            </div>
            <Textarea
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              className="flex-1 w-full resize-none border-0 rounded-none bg-background text-foreground px-6 py-6 focus-visible:ring-0 focus-visible:ring-offset-0 font-mono text-base leading-relaxed placeholder:text-muted-foreground"
              placeholder="Start typing your markdown here..."
            />
          </div>
        </ResizablePanel>

        <ResizableHandle
          withHandle
          className="bg-border hover:bg-foreground transition-all duration-200 w-0.5"
        />

        <ResizablePanel defaultSize={50} minSize={30}>
          <div className="h-full flex flex-col bg-muted">
            <div className="border-b-2 border-border px-6 py-3 bg-muted">
              <h2 className="text-xs font-bold text-foreground uppercase tracking-widest">
                Preview
              </h2>
            </div>
            <div className="flex-1 overflow-auto px-8 py-8 bg-background">
              <article className="prose prose-stone max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-h1:text-4xl prose-h1:border-b-2 prose-h1:border-border prose-h1:pb-2 prose-h2:text-3xl prose-h2:border-b prose-h2:border-border prose-h2:pb-2 prose-h3:text-2xl prose-headings:text-foreground prose-p:text-foreground prose-p:leading-relaxed prose-strong:text-foreground prose-strong:font-bold prose-em:text-foreground prose-code:text-foreground prose-code:bg-muted prose-code:px-2 prose-code:py-1 prose-code:rounded prose-code:border prose-code:border-border prose-pre:bg-muted prose-pre:text-foreground prose-pre:border-2 prose-pre:border-border prose-a:text-foreground prose-a:font-semibold prose-a:underline hover:prose-a:no-underline prose-blockquote:text-muted-foreground prose-blockquote:border-l-4 prose-blockquote:border-foreground prose-blockquote:italic prose-li:text-foreground prose-table:border-collapse prose-th:border-2 prose-th:border-border prose-th:bg-muted prose-th:p-3 prose-th:font-bold prose-td:border prose-td:border-border prose-td:p-3 prose-hr:border-2 prose-hr:border-border">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {markdown}
                </ReactMarkdown>
              </article>
            </div>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
};

export default MarkdownEditor;
