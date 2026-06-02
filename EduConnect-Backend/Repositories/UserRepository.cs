using EduConnect.Data;
using EduConnect.Enums;
using EduConnect.Exceptions;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class UserRepository : IUserRepository
{
    private readonly PgDbContext _context;
  
    public UserRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task AddUserAsync(User user)
    {
        try
        {
            _context.Users.Add(user);
            await _context.SaveChangesAsync();
        }
        catch(DbUpdateException ex)
        {
            throw new RepositoryException("Failed to add user to database.", ex);
        }
        
    }

    public async Task<User?> GetUserByEmailAsync(string email)
    {
        try
        {
            var normalizedEmail = email.Trim().ToLower();
            return await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);
        }
        catch(Exception ex)
        {
            throw new RepositoryException("Failed to fetch user by email!", ex);
        }
        
    }

    public async Task<User?> GetUserByPhoneAsync(string phone)
    {
        try
        {
            return await _context.Users.FirstOrDefaultAsync(u => u.PhoneNumber == phone);
        }
        catch(Exception ex)
        {
            throw new RepositoryException("Failed to fetch user by phone number!", ex);
        }
        
    }

    public async Task<List<User>> GetAllUsersAsync()
    {
        try
        {
            return await _context.Users.ToListAsync();
        }
        catch(Exception ex)
        {
            throw new RepositoryException("Failed to fetch users!", ex);
        }
        
    }

    public async Task<User?> GetUserByIdAsync(Guid id)
    {
        try
        {
            return await _context.Users.FirstOrDefaultAsync(u => u.Id == id);
        }
        catch(Exception ex)
        {
            throw new RepositoryException("Failed to fetch user by Id!", ex);
        }
    }

    public async Task UpdateUserAsync(User user)
    {
        try
        {
            _context.Users.Update(user);
            await _context.SaveChangesAsync();
        }
        catch(Exception ex)
        {
            throw new RepositoryException("Failed to update user!", ex);
        }
    }

    public async Task DeleteUserAsync(Guid id)
    {
        try
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
                throw new KeyNotFoundException($"User {id} not found.");

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            throw new RepositoryException("Cannot delete user because of related records.", ex);
        }
        catch (Exception ex) when (ex is not RepositoryException)
        {
            throw new RepositoryException("Failed to delete user!", ex);
        }
    }

    public async Task<List<User>> GetInstructorsByInstitutionProfileIdAsync(Guid institutionProfileId)
    {
        try
        {
            return await _context.Users
                .Where(u => u.Role == UserRole.Instructor && u.InstitutionProfileId == institutionProfileId)
                .OrderBy(u => u.FullName)
                .ToListAsync();
        }
        catch (Exception ex)
        {
            throw new RepositoryException("Failed to fetch institution instructors!", ex);
        }
    }

    public async Task<List<User>> GetUsersByRoleAsync(UserRole role)
    {
        try
        {
            return await _context.Users
                .Where(u => u.Role == role)
                .ToListAsync();
        }
        catch (Exception ex)
        {
            throw new RepositoryException("Failed to fetch users by role!", ex);
        }
    }
}