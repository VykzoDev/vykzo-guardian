import fs from 'fs/promises';
import path from 'path';

async function getDirectorySize(dirPath) {
    let size = 0;
    try {
        const files = await fs.readdir(dirPath, { withFileTypes: true });
        for (const file of files) {
            const filePath = path.join(dirPath, file.name);
            if (file.isDirectory()) {
                size += await getDirectorySize(filePath);
            } else {
                const stat = await fs.stat(filePath);
                size += stat.size;
            }
        }
    } catch (err) {}
    return size;
}

export async function scanForProjects(dirPath) {
    const projects = [];

    async function traverse(currentPath) {
        try {
            const entries = await fs.readdir(currentPath, { withFileTypes: true });
            
            let hasPackageJson = false;

            for (const entry of entries) {
                if (entry.name === 'package.json' && entry.isFile()) {
                    hasPackageJson = true;
                }
            }

            if (hasPackageJson) {
                const packageJsonPath = path.join(currentPath, 'package.json');
                const stat = await fs.stat(packageJsonPath);
                
                const nodeModulesPath = path.join(currentPath, 'node_modules');
                let size = 0;
                let hasNodeModules = false;

                try {
                    const nmStat = await fs.stat(nodeModulesPath);
                    if (nmStat.isDirectory()) {
                        hasNodeModules = true;
                        size = await getDirectorySize(nodeModulesPath);
                    }
                } catch (e) {}

                projects.push({
                    path: currentPath,
                    nodeModulesPath: hasNodeModules ? nodeModulesPath : null,
                    size,
                    lastModified: stat.mtime
                });
            }

            for (const entry of entries) {
                if (
                    entry.isDirectory() && 
                    entry.name !== 'node_modules' && 
                    !entry.name.startsWith('.')
                ) {
                    await traverse(path.join(currentPath, entry.name));
                }
            }

        } catch (err) {}
    }

    await traverse(dirPath);
    return projects;
}

export function formatBytes(bytes, decimals = 2) {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
