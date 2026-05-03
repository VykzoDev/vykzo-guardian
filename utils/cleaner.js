import fs from 'fs/promises';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { formatBytes } from './scanner.js';

export async function cleanProjects(projects) {
    const projectsWithModules = projects.filter(p => p.nodeModulesPath !== null && p.size > 0);

    if (projectsWithModules.length === 0) {
        console.log(chalk.yellow('Папки node_modules не найдены.'));
        return;
    }

    const choices = projectsWithModules.map(p => ({
        name: `${chalk.bold(p.path)} \n    Размер: ${chalk.cyan(formatBytes(p.size))} | Изменен: ${chalk.gray(p.lastModified.toLocaleDateString())}`,
        value: p.nodeModulesPath,
        short: p.path
    }));

    const { selectedPaths } = await inquirer.prompt([
        {
            type: 'checkbox',
            name: 'selectedPaths',
            message: 'Выберите проекты для очистки node_modules (Space - выделить, Enter - подтвердить):',
            choices,
            pageSize: 15
        }
    ]);

    if (selectedPaths.length === 0) {
        console.log(chalk.blue('Отмена: ни один проект не выбран.'));
        return;
    }

    const { confirm } = await inquirer.prompt([
        {
            type: 'confirm',
            name: 'confirm',
            message: chalk.red(`Вы уверены, что хотите безвозвратно удалить node_modules в ${selectedPaths.length} проектах?`),
            default: false
        }
    ]);

    if (!confirm) {
        console.log(chalk.blue('Удаление отменено.'));
        return;
    }

    let freedSpace = 0;

    for (const nmPath of selectedPaths) {
        try {
            const project = projectsWithModules.find(p => p.nodeModulesPath === nmPath);
            await fs.rm(nmPath, { recursive: true, force: true });
            freedSpace += project.size;
            console.log(chalk.green(`✔ Удалено: ${nmPath}`));
        } catch (err) {
            console.log(chalk.red(`✖ Ошибка при удалении ${nmPath}: ${err.message}`));
        }
    }

    console.log(chalk.bgGreen.black.bold(`\n Успешно освобождено: ${formatBytes(freedSpace)} `));
}
