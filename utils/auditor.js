import { exec } from 'child_process';
import util from 'util';
import chalk from 'chalk';
import ora from 'ora';

const execPromise = util.promisify(exec);

export async function runAudit(projects) {
    if (projects.length === 0) {
        console.log(chalk.yellow('Проекты для аудита не найдены.'));
        return;
    }

    console.log(chalk.bold(`\nНачинаем аудит безопасности для ${projects.length} проектов...\n`));

    for (const project of projects) {
        const spinner = ora(`Аудит: ${project.path}`).start();
        
        try {
            const { stdout } = await execPromise('npm audit --json', { cwd: project.path }).catch(e => e);
            
            if (!stdout) {
                 spinner.fail(chalk.red(`Ошибка: пустой вывод npm audit в ${project.path}`));
                 continue;
            }

            let report;
            try {
                report = JSON.parse(stdout);
            } catch (e) {
                spinner.fail(chalk.red(`Ошибка парсинга JSON отчета npm audit в ${project.path}`));
                continue;
            }

            const vulns = report.metadata?.vulnerabilities || {};
            const total = Object.values(vulns).reduce((sum, val) => sum + (typeof val === 'number' ? val : 0), 0);

            if (total === 0) {
                spinner.succeed(chalk.green(`Уязвимостей не найдено: ${project.path}`));
            } else {
                spinner.warn(chalk.yellow(`${project.path} - Найдено уязвимостей: ${total}`));
                
                const severityInfo = [];
                if (vulns.critical) severityInfo.push(chalk.red(`Critical: ${vulns.critical}`));
                if (vulns.high) severityInfo.push(chalk.redBright(`High: ${vulns.high}`));
                if (vulns.moderate) severityInfo.push(chalk.yellow(`Moderate: ${vulns.moderate}`));
                if (vulns.low) severityInfo.push(chalk.cyan(`Low: ${vulns.low}`));
                if (vulns.info) severityInfo.push(chalk.blue(`Info: ${vulns.info}`));

                if (severityInfo.length > 0) {
                    console.log(`    └─ ${severityInfo.join(' | ')}`);
                }
            }
        } catch (err) {
            spinner.fail(chalk.red(`Непредвиденная ошибка при аудите: ${err.message}`));
        }
    }
    
    console.log(chalk.bgBlue.white.bold('\n Аудит завершен! \n'));
}
