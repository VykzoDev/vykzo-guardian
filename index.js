#!/usr/bin/env node

import { Command } from 'commander';
import path from 'path';
import ora from 'ora';
import chalk from 'chalk';
import { scanForProjects } from './utils/scanner.js';
import { cleanProjects } from './utils/cleaner.js';
import { runAudit } from './utils/auditor.js';

const program = new Command();

program
    .name('vykzo-guardian')
    .description('CLI-утилита для аудита и очистки проектов Node.js')
    .version('1.0.0');

program
    .command('scan')
    .description('Сканировать директорию на наличие проектов с node_modules и предложить очистку')
    .argument('[dir]', 'Директория для сканирования', '.')
    .action(async (dir) => {
        const targetDir = path.resolve(process.cwd(), dir);
        console.log(chalk.cyan(`\n🔍 Сканирование директории: ${targetDir}\n`));
        
        const spinner = ora('Поиск Node.js проектов...').start();
        
        try {
            const projects = await scanForProjects(targetDir);
            spinner.succeed(`Сканирование завершено. Найдено проектов: ${projects.length}`);
            
            await cleanProjects(projects);
            
        } catch (err) {
            spinner.fail(`Ошибка при сканировании: ${err.message}`);
        }
    });

program
    .command('audit')
    .description('Запустить аудит безопасности во всех найденных проектах')
    .argument('[dir]', 'Директория для сканирования', '.')
    .action(async (dir) => {
        const targetDir = path.resolve(process.cwd(), dir);
        console.log(chalk.cyan(`\n🔍 Поиск проектов для аудита: ${targetDir}\n`));
        
        const spinner = ora('Поиск Node.js проектов...').start();
        
        try {
            const projects = await scanForProjects(targetDir);
            spinner.succeed(`Найдено проектов: ${projects.length}`);
            
            await runAudit(projects);
            
        } catch (err) {
            spinner.fail(`Ошибка при сканировании: ${err.message}`);
        }
    });

program.parse(process.argv);
