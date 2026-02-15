#!/bin/bash
# Setup script for Second Brain

echo "🧠 Setting up Second Brain..."

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check Ollama
echo -e "\n${YELLOW}Checking Ollama...${NC}"
if ! command -v ollama &> /dev/null; then
    echo -e "${RED}❌ Ollama not found${NC}"
    echo "Install with: brew install ollama"
    exit 1
fi

# Check if Ollama is running
if ! curl -s http://localhost:11434/api/tags &> /dev/null; then
    echo -e "${YELLOW}⚠️  Ollama not running. Starting...${NC}"
    ollama serve &
    sleep 2
fi

echo -e "${GREEN}✓ Ollama is running${NC}"

# Pull embedding model
echo -e "\n${YELLOW}Pulling embedding model (nomic-embed-text)...${NC}"
ollama pull nomic-embed-text

# Install Python deps
echo -e "\n${YELLOW}Installing Python dependencies...${NC}"
cd scripts
pip3 install -r requirements.txt

cd ..

# Install Node deps
echo -e "\n${YELLOW}Installing Node.js dependencies...${NC}"
npm install

# Create data directory
echo -e "\n${YELLOW}Creating data directories...${NC}"
mkdir -p data/chroma

# Check vault path
echo -e "\n${YELLOW}Checking Obsidian vault...${NC}"
VAULT_PATH="${OBSIDIAN_VAULT:-/Users/$USER/Library/Mobile Documents/iCloud~md~obsidian/Documents/Main}"
if [ -d "$VAULT_PATH" ]; then
    echo -e "${GREEN}✓ Vault found: $VAULT_PATH${NC}"
    FILE_COUNT=$(find "$VAULT_PATH" -name "*.md" ! -path "*/.*" | wc -l)
    echo "  Found $FILE_COUNT Markdown files"
else
    echo -e "${RED}⚠️  Vault not found at: $VAULT_PATH${NC}"
    echo "Set OBSIDIAN_VAULT in .env.local"
fi

# Check OpenRouter API key
echo -e "\n${YELLOW}Checking OpenRouter API key...${NC}"
if [ -z "$OPENROUTER_API_KEY" ] && ! grep -q "sk-or-v1-" .env.local 2>/dev/null; then
    echo -e "${RED}⚠️  OPENROUTER_API_KEY not set${NC}"
    echo "Add it to .env.local for hybrid queries"
else
    echo -e "${GREEN}✓ API key configured${NC}"
fi

echo -e "\n${GREEN}✅ Setup complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Update .env.local with your settings"
echo "2. Run: npm run index"
echo "3. Start: npm run dev"
echo ""
echo "Quick test:"
echo "  npm run stats    # Check index status"
echo "  npm run index    # Index your vault"
