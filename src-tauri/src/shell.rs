//! Windows shell integration. No fallback to filesystem deletion.
use crate::{kinds::extension, session::Item};
use std::{
    path::Path,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc,
    },
};
use windows::{
    core::{implement, w, Ref, Result as WinResult, HRESULT, HSTRING, PCWSTR},
    Win32::{
        Foundation::{E_ABORT, E_FAIL},
        System::Com::{
            CoCreateInstance, CoInitializeEx, CoUninitialize, CLSCTX_ALL, COINIT_APARTMENTTHREADED,
        },
        UI::{Shell::*, WindowsAndMessaging::SW_SHOWNORMAL},
    },
};

struct Apartment;

impl Apartment {
    fn init() -> WinResult<Self> {
        unsafe { CoInitializeEx(None, COINIT_APARTMENTTHREADED).ok()? };
        Ok(Self)
    }
}

impl Drop for Apartment {
    fn drop(&mut self) {
        unsafe { CoUninitialize() };
    }
}

pub fn open(item: Item) -> WinResult<()> {
    let _com = Apartment::init()?;
    let path = HSTRING::from(item.path.as_os_str());
    // Windows can associate script extensions with an interpreter. Only show those in Explorer.
    let reveal = item.kind == "blocked"
        || (item.kind == "text"
            && matches!(
                extension(&item.path).as_str(),
                "js" | "cjs" | "mjs" | "jsx" | "py" | "rb" | "lua" | "php" | "sh" | "bash"
            ));
    unsafe {
        if !reveal
            && ShellExecuteW(None, w!("open"), &path, None, None, SW_SHOWNORMAL).0 as isize > 32
        {
            return Ok(());
        }
        let pidl = ILCreateFromPathW(&path);
        if pidl.is_null() {
            return Err(E_FAIL.into());
        }
        let result = SHOpenFolderAndSelectItems(pidl, None, 0);
        ILFree(Some(pidl));
        result
    }
}

pub fn recycle(path: &Path) -> Result<(), String> {
    let _com = Apartment::init().map_err(|e| e.to_string())?;
    let recycled = Arc::new(AtomicBool::new(false));
    let guard: IFileOperationProgressSink = RecycleGuard(recycled.clone()).into();
    // One operation per item so a locked file cannot cancel the entire review.
    let perform = || -> WinResult<()> {
        unsafe {
            let op: IFileOperation = CoCreateInstance(&FileOperation, None, CLSCTX_ALL)?;
            op.SetOperationFlags(
                FOF_NO_UI | FOF_ALLOWUNDO | FOFX_EARLYFAILURE | FOFX_RECYCLEONDELETE,
            )?;
            let item: IShellItem =
                SHCreateItemFromParsingName(&HSTRING::from(path.as_os_str()), None)?;
            op.DeleteItem(&item, &guard)?;
            op.PerformOperations()?;
            if op.GetAnyOperationsAborted()?.as_bool() {
                return Err(E_ABORT.into());
            }
        }
        Ok(())
    };
    perform().map_err(|e| format!("Windows could not recycle this item. {e}"))?;
    if recycled.load(Ordering::Acquire) {
        Ok(())
    } else {
        Err("Windows did not confirm a move to the Recycle Bin.".into())
    }
}

#[implement(IFileOperationProgressSink)]
struct RecycleGuard(Arc<AtomicBool>);

type ShellRef<'a> = Ref<'a, IShellItem>;

#[allow(non_snake_case)]
impl IFileOperationProgressSink_Impl for RecycleGuard_Impl {
    fn PreDeleteItem(&self, flags: u32, _: ShellRef) -> WinResult<()> {
        // Veto the operation if the shell proposes permanent deletion.
        if flags & TSF_DELETE_RECYCLE_IF_POSSIBLE.0 as u32 == 0 {
            return Err(E_ABORT.into());
        }
        Ok(())
    }

    fn PostDeleteItem(
        &self,
        _: u32,
        _: ShellRef,
        hr: HRESULT,
        recycled: ShellRef,
    ) -> WinResult<()> {
        hr.ok()?;
        self.0.store(!recycled.is_null(), Ordering::Release);
        Ok(())
    }

    // Remaining callbacks are required by the Shell COM interface.
    fn StartOperations(&self) -> WinResult<()> {
        Ok(())
    }
    fn FinishOperations(&self, hr: HRESULT) -> WinResult<()> {
        hr.ok()
    }
    fn PreRenameItem(&self, _: u32, _: ShellRef, _: &PCWSTR) -> WinResult<()> {
        Ok(())
    }
    fn PostRenameItem(
        &self,
        _: u32,
        _: ShellRef,
        _: &PCWSTR,
        _: HRESULT,
        _: ShellRef,
    ) -> WinResult<()> {
        Ok(())
    }
    fn PreMoveItem(&self, _: u32, _: ShellRef, _: ShellRef, _: &PCWSTR) -> WinResult<()> {
        Ok(())
    }
    fn PostMoveItem(
        &self,
        _: u32,
        _: ShellRef,
        _: ShellRef,
        _: &PCWSTR,
        _: HRESULT,
        _: ShellRef,
    ) -> WinResult<()> {
        Ok(())
    }
    fn PreCopyItem(&self, _: u32, _: ShellRef, _: ShellRef, _: &PCWSTR) -> WinResult<()> {
        Ok(())
    }
    fn PostCopyItem(
        &self,
        _: u32,
        _: ShellRef,
        _: ShellRef,
        _: &PCWSTR,
        _: HRESULT,
        _: ShellRef,
    ) -> WinResult<()> {
        Ok(())
    }
    fn PreNewItem(&self, _: u32, _: ShellRef, _: &PCWSTR) -> WinResult<()> {
        Ok(())
    }
    fn PostNewItem(
        &self,
        _: u32,
        _: ShellRef,
        _: &PCWSTR,
        _: &PCWSTR,
        _: u32,
        _: HRESULT,
        _: ShellRef,
    ) -> WinResult<()> {
        Ok(())
    }
    fn UpdateProgress(&self, _: u32, _: u32) -> WinResult<()> {
        Ok(())
    }
    fn ResetTimer(&self) -> WinResult<()> {
        Ok(())
    }
    fn PauseTimer(&self) -> WinResult<()> {
        Ok(())
    }
    fn ResumeTimer(&self) -> WinResult<()> {
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn refuses_permanent_deletion() {
        let guard: IFileOperationProgressSink =
            RecycleGuard(Arc::new(AtomicBool::new(false))).into();
        unsafe {
            assert!(guard.PreDeleteItem(0, None).is_err());
            assert!(guard
                .PreDeleteItem(TSF_DELETE_RECYCLE_IF_POSSIBLE.0 as u32, None)
                .is_ok());
        }
    }

    #[test]
    #[ignore = "Moves only a newly created disposable test file into the Windows Recycle Bin"]
    fn recycle_disposable_file() {
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("Bin-der v2 recovery test.txt");
        std::fs::write(&file, "Disposable Bin-der test file").unwrap();
        recycle(&file).unwrap();
        assert!(!file.exists());
    }
}
