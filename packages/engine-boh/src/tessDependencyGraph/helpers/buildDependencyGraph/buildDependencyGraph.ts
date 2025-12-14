import fs from 'fs';
import path from 'path';
import * as ts from 'typescript';

/**
 * Dependency graph structure: maps file path to array of files it imports.
 */
type DependencyGraph = Map<string, string[]>;

/**
 * Builds a dependency graph by parsing TypeScript/JavaScript files.
 * Pro tier: Uses AST parsing for accurate dependency tracking.
 */
async function buildDependencyGraph({
  projectRoot,
}: {
  projectRoot: string;
}): Promise<DependencyGraph> {
  const graph = new Map<string, string[]>();
  const sourceFiles = getSourceFiles({ projectRoot });

  for (const filePath of sourceFiles) {
    const imports = extractImports({ filePath, projectRoot });
    graph.set(filePath, imports);
  }

  return graph;
}

/**
 * Gets all TypeScript/JavaScript source files in the project.
 */
function getSourceFiles({ projectRoot }: { projectRoot: string }): string[] {
  const sourceFiles: string[] = [];
  const extensions = ['.ts', '.tsx', '.js', '.jsx'];

  function walkDir(dir: string): void {
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        // Skip node_modules, dist, build, .git, etc.
        const shouldSkipEntry =
          entry.name.startsWith('.') ||
          entry.name === 'node_modules' ||
          entry.name === 'dist' ||
          entry.name === 'build' ||
          entry.name === '.git';

        if (shouldSkipEntry) {
          continue;
        }

        if (entry.isDirectory()) {
          walkDir(fullPath);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name);
          const isSourceFile = extensions.includes(ext);
          if (isSourceFile) {
            sourceFiles.push(fullPath);
          }
        }
      }
    } catch {
      // Skip directories we can't read (permissions, symlinks, etc.)
      return;
    }
  }

  walkDir(projectRoot);
  return sourceFiles;
}

/**
 * Extracts import statements from a file using TypeScript compiler API.
 */
function extractImports({
  filePath,
  projectRoot,
}: {
  filePath: string;
  projectRoot: string;
}): string[] {
  try {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const sourceFile = ts.createSourceFile(filePath, fileContent, ts.ScriptTarget.Latest, true);

    const imports: string[] = [];

    function visit(node: ts.Node): void {
      // Handle import declarations: import ... from 'module'
      const isImportDeclaration =
        ts.isImportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier);

      if (isImportDeclaration) {
        const modulePath = node.moduleSpecifier.text;
        const isLocalImport = modulePath.startsWith('.') || modulePath.startsWith('/');

        if (isLocalImport) {
          const resolvedPath = resolveImportPath({
            fromFile: filePath,
            importPath: modulePath,
            projectRoot,
          });

          if (resolvedPath) {
            imports.push(resolvedPath);
          }
        }
      }

      // Handle require() calls: require('module')
      const isRequireCall =
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 'require' &&
        node.arguments.length > 0 &&
        ts.isStringLiteral(node.arguments[0]);

      if (isRequireCall) {
        const firstArg = node.arguments[0];
        const isStringLiteral = ts.isStringLiteral(firstArg);
        const modulePath = isStringLiteral ? firstArg.text : '';
        const isLocalImport = modulePath.startsWith('.') || modulePath.startsWith('/');

        if (isLocalImport) {
          const resolvedPath = resolveImportPath({
            fromFile: filePath,
            importPath: modulePath,
            projectRoot,
          });

          if (resolvedPath) {
            imports.push(resolvedPath);
          }
        }
      }

      ts.forEachChild(node, visit);
    }

    visit(sourceFile);
    return imports;
  } catch {
    // If parsing fails, return empty array
    return [];
  }
}

/**
 * Resolves an import path to an actual file path.
 */
function resolveImportPath({
  fromFile,
  importPath,
  projectRoot,
}: {
  importPath: string;
  fromFile: string;
  projectRoot: string;
}): string | null {
  const fromDir = path.dirname(fromFile);
  const resolved = path.resolve(fromDir, importPath);

  // Try with extensions
  const extensions = [
    '.ts',
    '.tsx',
    '.js',
    '.jsx',
    '/index.ts',
    '/index.tsx',
    '/index.js',
    '/index.jsx',
  ];

  for (const ext of extensions) {
    const withExt = resolved + ext;
    const fileExists = fs.existsSync(withExt);

    if (fileExists) {
      try {
        const fileStats = fs.statSync(withExt);
        const isFile = fileStats.isFile();
        if (isFile) {
          const relativePath = path.relative(projectRoot, withExt);
          return relativePath.replace(/\\/g, '/');
        }
      } catch {
        // Skip if stat fails (symlinks, permissions, etc.)
        continue;
      }
    }
  }

  // Try without extension
  const fileExists = fs.existsSync(resolved);
  if (fileExists) {
    try {
      const fileStats = fs.statSync(resolved);
      const isFile = fileStats.isFile();
      if (isFile) {
        const relativePath = path.relative(projectRoot, resolved);
        return relativePath.replace(/\\/g, '/');
      }
    } catch {
      // Skip if stat fails
    }
  }

  return null;
}

export default buildDependencyGraph;
export type { DependencyGraph };
