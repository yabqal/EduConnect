using EduConnect.Data;
using EduConnect.Exceptions;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class CourseRepository : ICourseRepository
{
    private readonly PgDbContext _context;

    public CourseRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task SaveChangesAsync()
    {
        await _context.SaveChangesAsync();
    }

    // ===================== COURSE =====================

    public async Task AddCourseAsync(Course course)
    {
        try
        {
            _context.Courses.Add(course);
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            throw new RepositoryException("Failed to add course to database.", ex);
        }
    }

    public async Task<Course?> GetCourseByIdAsync(Guid courseId)
    {
        return await _context.Courses
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.CourseId == courseId);
    }

    public async Task<IEnumerable<Course>> GetAllCoursesAsync()
    {
        return await _context.Courses
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task UpdateCourseAsync(Course course)
    {
        _context.Courses.Update(course);
        await _context.SaveChangesAsync();
    }

    // ===================== MODULE =====================

    public async Task AddModuleAsync(Module module)
    {
        try
        {
            _context.Modules.Add(module);
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            throw new RepositoryException("Failed to add module.", ex);
        }
    }

    public async Task<Module?> GetModuleByIdAsync(Guid moudleId)
    {
        try
        {
            return await _context.Modules
                .AsNoTracking()
                .FirstOrDefaultAsync(m => m.ModuleId == moudleId);
        }
        catch(Exception ex)
        {
            throw new RepositoryException("Failed to get module by id.", ex);
        }
    }

    public async Task<IEnumerable<Module>> GetModulesByCourseIdAsync(Guid courseId)
    {
        return await _context.Modules
            .Where(m => m.CourseId == courseId)
            .OrderBy(m => m.OrderIndex)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task UpdateModuleAsync(Module module)
    {
        _context.Modules.Update(module);
        await _context.SaveChangesAsync();
    }

    public async Task<IEnumerable<Module>> GetModulesForUpdateAsync(Guid courseId)
    {
        return await _context.Modules
            .Where(m => m.CourseId == courseId)
            .OrderBy(m => m.OrderIndex)
            .ToListAsync();
    }

    // ===================== LESSON =====================

    public async Task AddLessonAsync(Lesson lesson)
    {
        try
        {
            _context.Lessons.Add(lesson);
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            throw new RepositoryException("Failed to add lesson.", ex);
        }
    }

    public async Task<Lesson?> GetLessonByIdAsync(Guid lessonId)
    {
        try
        {
            return await _context.Lessons
                .AsNoTracking()
                .FirstOrDefaultAsync(l => l.LessonId == lessonId);
        }
        catch(Exception ex)
        {
            throw new RepositoryException("Failed to get lesson by id.", ex);
        }
    }

    public async Task<IEnumerable<Lesson>> GetLessonsByModuleIdAsync(Guid moduleId)
    {
        return await _context.Lessons
            .Where(l => l.ModuleId == moduleId)
            .OrderBy(l => l.OrderIndex)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task UpdateLessonAsync(Lesson lesson)
    {
        _context.Lessons.Update(lesson);
        await _context.SaveChangesAsync();
    }

    public async Task<IEnumerable<Lesson>> GetLessonsForUpdateAsync(Guid moduleId)
    {
        return await _context.Lessons
            .Where(l => l.ModuleId == moduleId)
            .OrderBy(l => l.OrderIndex)
            .ToListAsync();
    }

    // ===================== MATERIAL =====================

    public async Task AddMaterialAsync(Material material)
    {
        try
        {
            _context.Materials.Add(material);
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            throw new RepositoryException("Failed to add material.", ex);
        }
    }

    public async Task<IEnumerable<Material>> GetMaterialsByLessonIdAsync(Guid lessonId)
    {
        return await _context.Materials
            .Where(m => m.LessonId == lessonId && m.MaterialStatus != EduConnect.Enums.MaterialStatus.Deleted)
            .OrderBy(m => m.OrderIndex)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task UpdateMaterialAsync(Material material)
    {
        _context.Materials.Update(material);
        await _context.SaveChangesAsync();
    }

    public async Task<IEnumerable<Material>> GetMaterialsForUpdateAsync(Guid lessonId)
    {
        return await _context.Materials
            .Where(m => m.LessonId == lessonId)
            .OrderBy(m => m.OrderIndex)
            .ToListAsync();
    }

    public async Task<Material?> GetMaterialByIdAsync(Guid materialId)
    {
        return await _context.Materials
            .AsNoTracking()
            .FirstOrDefaultAsync(m => m.MaterialId == materialId);
    }

    public async Task<Material?> GetMaterialForUpdateByIdAsync(Guid materialId)
    {
        return await _context.Materials
            .FirstOrDefaultAsync(m => m.MaterialId == materialId);
    }
}