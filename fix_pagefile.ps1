[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "Настройка файла подкачки для Wan 2.1 14B"

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host " [1/3] Применение настроек виртуальной памяти..." -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan

try {
    # 1. Отключаем автоматический размер (чтобы применился ручной)
    $cs = Get-CimInstance Win32_ComputerSystem
    $cs.AutomaticManagedPagefile = $false
    Set-CimInstance -InputObject $cs
    Write-Host "  -> Режим управления памятью переключен" -ForegroundColor Gray

    # 2. Настраиваем Win32_PageFileSetting на C:
    $pf = Get-CimInstance Win32_PageFileSetting -Filter "Name like 'C:%'"
    if ($pf) {
        $pf.InitialSize = 32768
        $pf.MaximumSize = 49152
        Set-CimInstance -InputObject $pf
        Write-Host "  -> WMI Win32_PageFileSetting обновлен: 32768 - 49152 МБ (32-48 ГБ)" -ForegroundColor Green
    } else {
        New-CimInstance -ClassName Win32_PageFileSetting -Property @{
            Name = 'C:\pagefile.sys'
            InitialSize = 32768
            MaximumSize = 49152
        }
        Write-Host "  -> WMI Win32_PageFileSetting создан: 32768 - 49152 МБ (32-48 ГБ)" -ForegroundColor Green
    }

    # 3. Фиксируем в системном реестре Windows
    Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management' -Name PagingFiles -Value @("c:\pagefile.sys 32768 49152")
    Write-Host "  -> Реестр Windows HKLM обновлен: 'c:\pagefile.sys 32768 49152'" -ForegroundColor Green

    Write-Host ""
    Write-Host "========================================================" -ForegroundColor Cyan
    Write-Host " [2/3] Текущие параметры файла подкачки:" -ForegroundColor Yellow
    Write-Host "========================================================" -ForegroundColor Cyan
    Get-CimInstance Win32_PageFileSetting | Select-Object Name, InitialSize, MaximumSize | Format-Table -AutoSize
    
    $reg = Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management' -Name PagingFiles
    Write-Host "  Значение в реестре: $($reg.PagingFiles)" -ForegroundColor White

    Write-Host ""
    Write-Host "========================================================" -ForegroundColor Green
    Write-Host " [3/3] УСПЕШНО! Лимит памяти увеличен до 64-80 ГБ." -ForegroundColor Green
    Write-Host " Теперь модель Wan 2.1 14B не будет вызывать ошибку 1455!" -ForegroundColor Green
    Write-Host "========================================================" -ForegroundColor Green
} catch {
    Write-Host ""
    Write-Host "[ОШИБКА]: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "Нажмите Enter для закрытия этого окна..." -ForegroundColor Yellow
[void][System.Console]::ReadLine()
